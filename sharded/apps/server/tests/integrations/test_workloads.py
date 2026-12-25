from copy import deepcopy
from typing import Any
from unittest.mock import Mock, call

import pytest

from deployments.schemas import ApplicationConfig
from integrations.kubernetes.client import ClusterClient, NamespaceUnavailable, OwnershipConflict
from integrations.kubernetes.workloads import apply_workloads, manifests
from tests.deployments.factories import config

GET = call.items("pay-dev", ("Deployment", "Service"))
SELECTOR = {"sharded.io/owner-id": "owner", "sharded.io/workload": "api"}
LABELS = {**SELECTOR, "app.kubernetes.io/managed-by": "sharded"}
META = {"name": "api", "namespace": "pay-dev", "labels": LABELS}
PORT = {"name": "http", "containerPort": 8080}
LIMITS = {"cpu": "250m", "memory": "128Mi"}
DEPLOYMENT: dict[str, Any] = {
    "apiVersion": "apps/v1",
    "kind": "Deployment",
    "metadata": META,
    "spec": {
        "replicas": 2,
        "selector": {"matchLabels": SELECTOR},
        "strategy": {
            "type": "RollingUpdate",
            "rollingUpdate": {"maxSurge": 0, "maxUnavailable": 1},
        },
        "template": {
            "metadata": {"labels": LABELS},
            "spec": {
                "serviceAccountName": "sharded-workload",
                "automountServiceAccountToken": False,
                "containers": [
                    {
                        "name": "api",
                        "image": "example/jobs:1",
                        "resources": {"limits": LIMITS, "requests": LIMITS},
                        "env": [
                            {"name": "MODE", "value": "test"},
                            {
                                "name": "DB",
                                "valueFrom": {"secretKeyRef": {"name": "db", "key": "url"}},
                            },
                        ],
                        "ports": [PORT],
                        "securityContext": {
                            "allowPrivilegeEscalation": False,
                            "capabilities": {"drop": ["ALL"]},
                        },
                        "command": ["serve"],
                    }
                ],
            },
        },
    },
}
SERVICE: dict[str, Any] = {
    "apiVersion": "v1",
    "kind": "Service",
    "metadata": META,
    "spec": {
        "type": "ClusterIP",
        "selector": SELECTOR,
        "ports": [{"name": "http", "port": 8080, "targetPort": 8080}],
    },
}
VERSION = {"uid": "object-id", "resourceVersion": "42"}


def web() -> ApplicationConfig:
    data = config()
    workload = data["workloads"].pop("jobs")
    data["workloads"]["api"] = {
        **workload,
        "type": "web",
        "replicas": 2,
        "ports": [PORT],
        "command": ["serve"],
        "env": {"MODE": "test"},
        "secrets": {"DB": {"secretRef": "db", "key": "url"}},
    }
    return ApplicationConfig.model_validate(data)


def apply(spec: ApplicationConfig, run: Mock) -> None:
    apply_workloads(client=run, namespace="pay-dev", owner="owner", config=spec)


def output(*items: object) -> Mock:
    kube = Mock(spec=ClusterClient)
    kube.items.return_value = list(items)
    return kube


def create(obj: object) -> Any:
    return call.create(obj, namespace="pay-dev")


def repair(kind: str, changes: dict[str, Any]) -> Any:
    ops = [
        {"op": "test", "path": "/metadata/uid", "value": "object-id"},
        {"op": "test", "path": "/metadata/resourceVersion", "value": "42"},
        *[{"op": "add", "path": p, "value": v} for p, v in changes.items()],
    ]
    return call.patch(kind, "api", "pay-dev", ops)


def test_render_and_create() -> None:
    assert manifests(web(), "pay-dev", "owner") == {
        ("Deployment", "api"): DEPLOYMENT,
        ("Service", "api"): SERVICE,
    }
    run = output()
    apply(web(), run)
    assert run.mock_calls == [GET, create(DEPLOYMENT), create(SERVICE)]


@pytest.mark.parametrize(
    ("cpu", "memory", "expected"),
    [
        (1000, 1024, ("1", "1Gi")),
        (1000000, 1024**2, ("1k", "1Ti")),
        (10**9, 1024**3, ("1M", "1Pi")),
    ],
)
def test_worker(cpu: int, memory: int, expected: tuple[str, str]) -> None:
    data = config()
    data["workloads"]["jobs"]["limits"] = {"cpu_millicores": cpu, "memory_mib": memory}
    rendered = manifests(ApplicationConfig.model_validate(data), "pay-dev", "owner")
    assert list(rendered) == [("Deployment", "jobs")]
    container = rendered["Deployment", "jobs"]["spec"]["template"]["spec"]["containers"][0]
    assert container["resources"]["limits"] == {"cpu": expected[0], "memory": expected[1]}


def test_idempotent() -> None:
    service = deepcopy(SERVICE)
    service["spec"]["clusterIP"] = "10.0.0.1"
    deployment = deepcopy(DEPLOYMENT)
    deployment["spec"]["template"]["spec"]["containers"][0]["ports"][0]["protocol"] = "TCP"
    unrelated = {"kind": "Service", "metadata": {"name": "foreign", "namespace": "pay-dev"}}
    run = output(service, deployment, unrelated)
    apply(web(), run)
    assert run.mock_calls == [GET]


def test_guarded_patch() -> None:
    deployment = {
        **DEPLOYMENT,
        "metadata": {**META, **VERSION},
        "spec": {**DEPLOYMENT["spec"], "replicas": 1},
    }
    service = {**SERVICE, "metadata": {**META, **VERSION}, "spec": {**SERVICE["spec"], "ports": []}}
    run = output(deployment, service)
    apply(web(), run)
    assert run.mock_calls == [
        GET,
        repair("Deployment", {"/spec": DEPLOYMENT["spec"]}),
        repair(
            "Service",
            {
                "/spec/type": "ClusterIP",
                "/spec/selector": SELECTOR,
                "/spec/ports": SERVICE["spec"]["ports"],
            },
        ),
    ]


def test_retire() -> None:
    deployment = {**DEPLOYMENT, "metadata": {**META, **VERSION}}
    service = {**SERVICE, "metadata": {**META, **VERSION}}
    run = output(deployment, service)
    apply(ApplicationConfig.model_validate(config()), run)
    assert len(run.mock_calls) == 4
    assert repair("Deployment", {"/spec/replicas": 0}) in run.mock_calls
    assert repair("Service", {"/spec/selector": {"sharded.io/retired": "owner"}}) in run.mock_calls


@pytest.mark.parametrize(
    "metadata",
    [
        {**META, "namespace": "other"},
        {**META, "labels": {**LABELS, "sharded.io/owner-id": "other"}},
        {**META, "labels": {**LABELS, "sharded.io/workload": "other"}},
        {**META, "labels": {**LABELS, "app.kubernetes.io/managed-by": "other"}},
    ],
)
def test_foreign(metadata: dict[str, Any]) -> None:
    run = output({**SERVICE, "metadata": metadata})
    with pytest.raises(OwnershipConflict):
        apply(web(), run)
    assert run.mock_calls == [GET]


@pytest.mark.parametrize(
    "obj", [{}, {"metadata": None}, {**SERVICE, "metadata": {**META, "deletionTimestamp": "now"}}]
)
def test_unavailable(obj: dict[str, Any]) -> None:
    run = output(obj)
    with pytest.raises(NamespaceUnavailable):
        apply(web(), run)
    assert run.mock_calls == [GET]


def test_omitted_empty_lists() -> None:
    spec = ApplicationConfig.model_validate(config())
    obj = manifests(spec, "pay-dev", "owner")["Deployment", "jobs"]
    container = obj["spec"]["template"]["spec"]["containers"][0]
    del container["command"], container["ports"], container["env"]
    run = output(obj)
    apply(spec, run)
    assert run.mock_calls == [GET]


def test_repair_missing_template_after_unrelated_item() -> None:
    other = {"kind": "Service", "metadata": {"name": "other", "namespace": "pay-dev"}}
    broken = {
        **DEPLOYMENT,
        "metadata": {**META, **VERSION},
        "spec": {**DEPLOYMENT["spec"], "template": None},
    }
    run = output(other, broken, SERVICE)
    apply(web(), run)
    assert run.mock_calls == [GET, repair("Deployment", {"/spec": DEPLOYMENT["spec"]})]
