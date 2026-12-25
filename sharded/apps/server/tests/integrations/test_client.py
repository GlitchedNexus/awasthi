import json
from collections.abc import Iterator
from pathlib import Path
from tempfile import NamedTemporaryFile
from unittest.mock import Mock, patch

import pytest
from kubernetes import client, config
from kubernetes.client.exceptions import ApiException
from urllib3.exceptions import HTTPError

from integrations.kubernetes.client import (
    ClusterClient,
    NamespaceUnavailable,
    cluster_client,
    is_ready,
)


@pytest.fixture
def contexts(monkeypatch: pytest.MonkeyPatch) -> Iterator[Path]:
    # Isolate kubeconfig files even when a test runner forks a shared pytest session.
    with NamedTemporaryFile() as temporary:
        path = Path(temporary.name)
        write_contexts(path)
        monkeypatch.setattr(config.kube_config, "KUBE_CONFIG_DEFAULT_LOCATION", str(path))
        yield path


def write_contexts(path: Path) -> None:
    names = ["east", "west"]
    path.write_text(
        json.dumps(
            {
                "current-context": "west",
                "contexts": [{"name": n, "context": {"cluster": n, "user": n}} for n in names],
                "clusters": [
                    {"name": n, "cluster": {"server": f"https://{n}.invalid"}} for n in names
                ],
                "users": [{"name": n, "user": {"token": f"test-{n}"}} for n in names],
            }
        )
    )


@pytest.fixture
def request_api() -> Iterator[Mock]:
    with patch.object(client.ApiClient, "call_api") as api:
        api.return_value.status = 200
        api.return_value.response.data = b'{"items":[{"metadata":{"name":"jobs"}}]}'
        yield api


@pytest.mark.usefixtures("contexts")
def test_isolated_clients(request_api: Mock) -> None:
    with (
        patch.object(client.Configuration, "set_default") as default,
        patch.object(client.ApiClient, "close") as close,
    ):
        with cluster_client("east") as east, cluster_client("west") as west:
            assert east.api.configuration is not west.api.configuration
            assert east.api.configuration.retries == 0
            east.read("Namespace", "one")
            west.read("Namespace", "two")
            east.read("Namespace", "three")
        assert close.call_count == 2
        default.assert_not_called()
    assert [
        (c.args[0], c.args[1], c.args[2]["authorization"], c.kwargs)
        for c in request_api.call_args_list
    ] == [
        (
            "GET",
            f"https://{n}.invalid/api/v1/namespaces/{name}",
            f"Bearer test-{n}",
            {"_request_timeout": 5},
        )
        for n, name in [("east", "one"), ("west", "two"), ("east", "three")]
    ]


@pytest.mark.usefixtures("contexts")
@pytest.mark.parametrize(
    ("status", "output", "expected"),
    [(200, b"ok\n", True), (200, b"bad", False), (201, b"ok", False), (199, b"ok", False)],
)
def test_readiness(request_api: Mock, status: int, output: bytes, expected: bool) -> None:
    request_api.return_value.status = status
    request_api.return_value.read.return_value = output
    assert is_ready("east") is expected
    args = request_api.call_args.args
    assert args[:2] == ("GET", "https://east.invalid/readyz")
    assert args[2]["authorization"] == "Bearer test-east"
    assert request_api.call_args.kwargs == {"_request_timeout": 5}


@pytest.mark.usefixtures("contexts")
def test_missing_context(request_api: Mock) -> None:
    assert is_ready("unknown") is False
    request_api.assert_not_called()


@pytest.fixture
def kube(contexts: Path) -> Iterator[ClusterClient]:
    with cluster_client("east") as kube:
        yield kube


@pytest.mark.parametrize("error", [HTTPError(), OSError(), ApiException(status=403)])
def test_failure(kube: ClusterClient, request_api: Mock, error: Exception) -> None:
    request_api.side_effect = error
    assert is_ready("east") is False
    with pytest.raises(NamespaceUnavailable, match="^$"):
        kube.read("Namespace", "pay")


def test_only_missing_reads_are_optional(kube: ClusterClient, request_api: Mock) -> None:
    request_api.side_effect = ApiException(status=404)
    assert kube.read("Namespace", "pay") == b""
    with pytest.raises(NamespaceUnavailable, match="^$"):
        kube.create({"kind": "Namespace", "metadata": {"name": "pay"}})


@pytest.mark.parametrize("data", [b"", b"bad", b"{}", b"null", b'{"items":{}}'])
def test_no_partial_lists(kube: ClusterClient, request_api: Mock, data: bytes) -> None:
    request_api.return_value.response.data = data
    with pytest.raises(NamespaceUnavailable, match="^$"):
        kube.items("dev", ("Pod",))


def test_resources(kube: ClusterClient, request_api: Mock) -> None:
    assert kube.items("dev", ("Deployment", "Service", "Pod"), label_selector="owner=one") == [
        {"kind": kind, "metadata": {"name": "jobs"}} for kind in ("Deployment", "Service", "Pod")
    ]
    assert [c.args[:2] for c in request_api.call_args_list] == [
        ("GET", f"https://east.invalid/{path}?labelSelector=owner%3Done")
        for path in [
            "apis/apps/v1/namespaces/dev/deployments",
            "api/v1/namespaces/dev/services",
            "api/v1/namespaces/dev/pods",
        ]
    ]


@pytest.mark.parametrize(
    ("kind", "path"),
    [
        ("NetworkPolicy", "apis/networking.k8s.io/v1/namespaces/dev/networkpolicies"),
        ("ServiceAccount", "api/v1/namespaces/dev/serviceaccounts"),
        ("ResourceQuota", "api/v1/namespaces/dev/resourcequotas"),
    ],
)
def test_reads(kube: ClusterClient, request_api: Mock, kind: str, path: str) -> None:
    assert kube.read(kind, "test", namespace="dev") == request_api.return_value.response.data
    assert request_api.call_args.args[:2] == ("GET", f"https://east.invalid/{path}/test")


@pytest.mark.parametrize(
    ("kind", "path"),
    [
        ("NetworkPolicy", "apis/networking.k8s.io/v1/namespaces/dev/networkpolicies"),
        ("ServiceAccount", "api/v1/namespaces/dev/serviceaccounts"),
        ("ResourceQuota", "api/v1/namespaces/dev/resourcequotas"),
        ("Deployment", "apis/apps/v1/namespaces/dev/deployments"),
        ("Service", "api/v1/namespaces/dev/services"),
    ],
)
def test_writes(kube: ClusterClient, request_api: Mock, kind: str, path: str) -> None:
    manifest = {
        "kind": kind,
        "metadata": {"name": "test"},
        **{
            "Deployment": {
                "spec": {
                    "selector": {"matchLabels": {"app": "test"}},
                    "template": {
                        "metadata": {"labels": {"app": "test"}},
                        "spec": {"containers": [{"name": "jobs", "image": "example/jobs:1"}]},
                    },
                }
            }
        }.get(kind, {}),
    }
    assert kube.create(manifest, namespace="dev") == request_api.return_value.response.data
    assert request_api.call_args.args[:2] == ("POST", f"https://east.invalid/{path}")
    assert request_api.call_args.args[3] == manifest
    ops = [{"op": "test", "path": "/metadata/uid", "value": "uid"}]
    assert kube.patch(kind, "test", "dev", ops) == request_api.return_value.response.data
    args = request_api.call_args.args
    assert args[:2] == ("PATCH", f"https://east.invalid/{path}/test")
    assert args[2]["Content-Type"] == "application/json-patch+json"
    assert args[3] == ops


@pytest.mark.parametrize("cluster", [{}, {"server": None}])
def test_missing_server(contexts: Path, request_api: Mock, cluster: dict[str, object]) -> None:
    data = json.loads(contexts.read_text())
    data["clusters"][0]["cluster"] = cluster
    contexts.write_text(json.dumps(data))
    assert is_ready("east") is False
    request_api.assert_not_called()


def test_raw_read_contract(kube: ClusterClient) -> None:
    with patch.object(client.CoreV1Api, "read_namespace") as read:
        read.return_value.data = b"{}"
        assert ClusterClient("east", kube.api).read("Namespace", "test") == b"{}"
    read.assert_called_once_with(name="test", _preload_content=False, _request_timeout=5)


def test_explicit_sdk_write_options(kube: ClusterClient) -> None:
    manifest = {"kind": "Service", "metadata": {"name": "jobs"}}
    operations = [{"op": "test", "path": "/metadata/uid", "value": "expected"}]
    with (
        patch.object(client.CoreV1Api, "create_namespaced_service") as create,
        patch.object(client.CoreV1Api, "patch_namespaced_service") as patch_service,
    ):
        create.return_value.data = patch_service.return_value.data = b"{}"
        cluster = ClusterClient("east", kube.api)
        assert cluster.create(manifest, namespace="dev") == b"{}"
        assert cluster.patch("Service", "jobs", "dev", operations) == b"{}"
    create.assert_called_once_with(
        namespace="dev", body=manifest, _request_timeout=5, _preload_content=False
    )
    patch_service.assert_called_once_with(
        name="jobs",
        namespace="dev",
        body=operations,
        _content_type="application/json-patch+json",
        _request_timeout=5,
        _preload_content=False,
    )
