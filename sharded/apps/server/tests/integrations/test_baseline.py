import json
from collections.abc import Iterator, Mapping
from typing import Any
from unittest.mock import Mock, call, patch

import pytest

from integrations.kubernetes.baseline import ensure_baseline
from integrations.kubernetes.namespaces import NamespaceUnavailable, OwnershipConflict

MODULE = "integrations.kubernetes.baseline."
LABELS = {"sharded.io/owner-id": "local"}
META = {"namespace": "pay-dev", "labels": LABELS}
POLICY = {
    "apiVersion": "networking.k8s.io/v1",
    "kind": "NetworkPolicy",
    "metadata": {"name": "sharded-ingress", **META},
    "spec": {
        "podSelector": {},
        "policyTypes": ["Ingress"],
        "ingress": [{"from": [{"podSelector": {}}]}],
    },
}
QUOTA = {
    "apiVersion": "v1",
    "kind": "ResourceQuota",
    "metadata": {"name": "sharded-quota", **META},
    "spec": {"hard": {"pods": "10", "limits.cpu": "2", "limits.memory": "2Gi"}},
}
ACCOUNT = {
    "apiVersion": "v1",
    "kind": "ServiceAccount",
    "metadata": {"name": "sharded-workload", **META},
    "automountServiceAccountToken": False,
}
POLICY_METADATA = {"name": "sharded-ingress", **META, "uid": "uid-1", "resourceVersion": "7"}


def encode(data: object) -> bytes:
    return json.dumps(data).encode()


def run() -> None:
    ensure_baseline(
        context="east",
        name="pay-dev",
        labels=LABELS,
        max_pods=10,
        cpu_millicores=2000,
        memory_mib=2048,
    )


@pytest.fixture
def namespace() -> Iterator[Mock]:
    with patch(MODULE + "ensure_namespace") as check:
        yield check


@pytest.fixture
def kubectl() -> Iterator[Mock]:
    with patch(MODULE + "run_kubectl") as command:
        yield command


def lookup(kind: str, name: str) -> Any:
    return call(
        "east", "get", kind, name, "--namespace", "pay-dev", "--ignore-not-found", "-o", "json"
    )


def create(manifest: Mapping[str, object]) -> Any:
    return call(
        "east",
        "create",
        "--namespace",
        "pay-dev",
        "-f",
        "-",
        "-o",
        "json",
        payload=encode(manifest),
    )


def test_namespace_first(namespace: Mock, kubectl: Mock) -> None:
    namespace.side_effect = OwnershipConflict
    with pytest.raises(OwnershipConflict):
        run()
    namespace.assert_called_once_with(context="east", name="pay-dev", labels=LABELS)
    assert kubectl.call_count == 0


@pytest.mark.usefixtures("namespace")
def test_missing_and_repeat(kubectl: Mock) -> None:
    kubectl.side_effect = [
        b"",
        encode(POLICY),
        b"",
        encode(QUOTA),
        b"",
        encode(ACCOUNT),
        encode({**POLICY, "metadata": {**POLICY_METADATA, "labels": {**LABELS, "extra": "ok"}}}),
        encode({**QUOTA, "status": {"used": {}}}),
        encode({**ACCOUNT, "imagePullSecrets": [{"name": "registry"}]}),
    ]
    run()
    run()
    policy = lookup("NetworkPolicy", "sharded-ingress")
    quota = lookup("ResourceQuota", "sharded-quota")
    account = lookup("ServiceAccount", "sharded-workload")
    assert kubectl.call_args_list == [
        policy,
        create(POLICY),
        quota,
        create(QUOTA),
        account,
        create(ACCOUNT),
        policy,
        quota,
        account,
    ]


@pytest.mark.usefixtures("namespace")
@pytest.mark.parametrize(
    ("manifest", "field"),
    [(POLICY, "spec"), (QUOTA, "spec"), (ACCOUNT, "automountServiceAccountToken")],
)
def test_guarded_repair(kubectl: Mock, manifest: dict[str, Any], field: str) -> None:
    metadata = {**manifest["metadata"], "uid": "u", "resourceVersion": "8"}
    drifted = {**manifest, "metadata": metadata, field: None}
    kubectl.side_effect = [
        encode(item)
        for base in [POLICY, QUOTA, ACCOUNT]
        for item in ([drifted, manifest] if base == manifest else [base])
    ]
    run()
    operations = [
        {"op": "test", "path": "/metadata/uid", "value": "u"},
        {"op": "test", "path": "/metadata/resourceVersion", "value": "8"},
        {"op": "add", "path": "/" + field, "value": manifest[field]},
    ]
    assert kubectl.call_count == 4
    assert (
        call(
            "east",
            "patch",
            manifest["kind"],
            metadata["name"],
            "--namespace",
            "pay-dev",
            "--type=json",
            "-p",
            json.dumps(operations),
            "-o",
            "json",
        )
        in kubectl.call_args_list
    )


@pytest.mark.usefixtures("namespace")
@pytest.mark.parametrize(
    "other",
    [
        {**POLICY, "apiVersion": "v1"},
        {**POLICY, "kind": "ServiceAccount"},
        {**POLICY, "metadata": {**POLICY_METADATA, "namespace": "other"}},
        {**POLICY, "metadata": {**POLICY_METADATA, "name": "other"}},
        {**POLICY, "metadata": {"name": "sharded-ingress", "namespace": "pay-dev"}},
        {**POLICY, "metadata": {**POLICY_METADATA, "labels": {"sharded.io/owner-id": "foreign"}}},
    ],
)
def test_never_modify_foreign_object(kubectl: Mock, other: dict[str, Any]) -> None:
    kubectl.return_value = encode(other)
    with pytest.raises(OwnershipConflict):
        run()
    assert kubectl.call_args_list == [lookup("NetworkPolicy", "sharded-ingress")]


@pytest.mark.usefixtures("namespace")
@pytest.mark.parametrize(
    "responses",
    [
        [b"not JSON"],
        [b"null"],
        [b"{}"],
        [encode({**POLICY, "metadata": {**POLICY_METADATA, "deletionTimestamp": "now"}})],
        [encode({**POLICY, "spec": {}})],
        [b"", encode({**POLICY, "spec": {}})],
        [encode({**POLICY, "metadata": POLICY_METADATA, "spec": {}}), NamespaceUnavailable()],
        [
            encode(POLICY),
            encode(QUOTA),
            b"",
            encode({**ACCOUNT, "automountServiceAccountToken": True}),
        ],
    ],
)
def test_no_false_readiness(kubectl: Mock, responses: list[object]) -> None:
    kubectl.side_effect = responses
    with pytest.raises(NamespaceUnavailable):
        run()
    assert kubectl.call_count == len(responses)


@pytest.mark.usefixtures("namespace")
@pytest.mark.parametrize(
    ("pods", "cpu", "memory", "expected"),
    [
        (2, 250, 128, ("2", "250m", "128Mi")),
        (1000, 1000, 1024, ("1k", "1", "1Gi")),
        (10**6, 10**6, 1024**2, ("1M", "1k", "1Ti")),
        (10**9, 10**9, 1024**3, ("1G", "1M", "1Pi")),
    ],
)
def test_custom_quota(
    kubectl: Mock, pods: int, cpu: int, memory: int, expected: tuple[str, str, str]
) -> None:
    quota = {
        **QUOTA,
        "spec": {
            "hard": {"pods": expected[0], "limits.cpu": expected[1], "limits.memory": expected[2]}
        },
    }
    kubectl.side_effect = [encode(POLICY), b"", encode(quota), encode(ACCOUNT)]
    ensure_baseline(
        context="east",
        name="pay-dev",
        labels=LABELS,
        max_pods=pods,
        cpu_millicores=cpu,
        memory_mib=memory,
    )
    assert kubectl.call_args_list[2] == create(quota)


def test_invalid_quantity() -> None:
    from integrations.kubernetes.baseline import _quantity

    with pytest.raises(ValueError, match="^Quantity outside supported range$"):
        _quantity(0, 1000, ("", "k", "M"))
