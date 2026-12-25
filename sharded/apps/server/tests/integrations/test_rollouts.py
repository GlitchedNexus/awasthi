import json
from typing import Any
from unittest.mock import patch

import pytest

from deployments.schemas import ApplicationConfig
from integrations.kubernetes.namespaces import NamespaceUnavailable
from integrations.kubernetes.rollouts import observe_rollout
from integrations.kubernetes.workloads import manifests
from tests.deployments.factories import config

type Object = dict[str, Any]
RUN = "integrations.kubernetes.rollouts.run_kubectl"
CONFIG = ApplicationConfig.model_validate(config())
DEPLOYMENT = manifests(CONFIG, "pay-dev", "owner")["Deployment", "jobs"]
META = DEPLOYMENT["metadata"]
COUNTS = {
    "observedGeneration": 3,
    "replicas": 1,
    "readyReplicas": 1,
    "availableReplicas": 1,
    "updatedReplicas": 1,
}
READY = {"type": "Ready", "status": "True"}
POD: Object = {
    "kind": "Pod",
    "metadata": {**META, "name": "jobs-b"},
    "spec": {"env": "hidden"},
    "status": {"phase": "Running", "conditions": [READY]},
}
HEALTHY = {"name": "jobs-b", "phase": "Running", "ready": True, "restarts": 0, "reasons": []}
REPORT = {
    "state": "ready",
    "desired": 1,
    "ready": 1,
    "available": 1,
    "updated": 1,
    "reasons": [],
    "pods": [HEALTHY],
}


def deployment(**status: Any) -> Object:
    return {**DEPLOYMENT, "metadata": {**META, "generation": 3}, "status": {**COUNTS, **status}}


def report(*items: Object, spec: ApplicationConfig = CONFIG) -> Object:
    with patch(RUN, return_value=json.dumps({"items": items}).encode()) as run:
        result = observe_rollout(context="east", namespace="pay-dev", owner="owner", config=spec)
    run.assert_called_once_with(
        "east",
        "get",
        "deployments.apps,pods",
        "--namespace",
        "pay-dev",
        "-l",
        "sharded.io/owner-id=owner",
        "-o",
        "json",
    )
    return result


def test_ready() -> None:
    assert report(deployment(), POD) == {"state": "ready", "workloads": {"jobs": REPORT}}


@pytest.mark.parametrize("field", COUNTS)
def test_wait_for_controller(field: str) -> None:
    assert report(deployment(**{field: 0}), POD)["state"] == "progressing"


@pytest.mark.parametrize(
    "status",
    [
        {},
        {"phase": "Pending", "conditions": [READY]},
        {"phase": "Running", "conditions": [{"type": "ContainersReady", "status": "True"}]},
        {"phase": "Running", "conditions": [{"type": "Ready", "status": "False"}]},
    ],
)
def test_wait_for_pods(status: Object) -> None:
    result = report(deployment(), {**POD, "status": status})
    assert result["state"] == "progressing"
    assert result["workloads"]["jobs"]["pods"][0]["ready"] is False


@pytest.mark.parametrize(
    "meta",
    [
        {"namespace": "other"},
        {"deletionTimestamp": "now"},
        {"labels": {}},
        {"labels": {**META["labels"], "sharded.io/owner-id": "other"}},
        {"labels": {**META["labels"], "sharded.io/workload": "retired"}},
        {"labels": {**META["labels"], "app.kubernetes.io/managed-by": "other"}},
    ],
)
def test_ignore_foreign_pods(meta: Object) -> None:
    result = report({**POD, "metadata": {**POD["metadata"], **meta}}, deployment())
    assert result["workloads"]["jobs"] == {**REPORT, "state": "progressing", "pods": []}


def test_missing_and_mismatch() -> None:
    missing = report({**deployment(), "metadata": {**META, "name": "wrong"}})
    assert missing["workloads"]["jobs"] == {
        "state": "degraded",
        "reasons": ["DeploymentMissing"],
        "desired": 1,
        "ready": 0,
        "available": 0,
        "updated": 0,
        "pods": [],
    }
    changed = report({**deployment(), "spec": {"replicas": 1}}, POD)
    assert changed["workloads"]["jobs"] == {
        **REPORT,
        "state": "degraded",
        "reasons": ["SpecMismatch"],
    }


def test_scaled_down() -> None:
    spec = ApplicationConfig.model_validate(config())
    spec.workloads["jobs"].replicas = 0
    obj = manifests(spec, "pay-dev", "owner")["Deployment", "jobs"]
    obj["metadata"]["generation"] = 2
    obj["status"] = {"observedGeneration": 2}
    assert report(obj, spec=spec)["workloads"]["jobs"] == {
        "state": "ready",
        "desired": 0,
        "ready": 0,
        "available": 0,
        "updated": 0,
        "reasons": [],
        "pods": [],
    }
    assert report(obj, POD, spec=spec)["state"] == "progressing"


def test_failures_and_order() -> None:
    failed = {
        **POD,
        "metadata": {**META, "name": "jobs-a"},
        "status": {
            "phase": "Failed",
            "conditions": [{"type": "PodScheduled", "status": "False", "message": "private"}],
            "initContainerStatuses": [
                {"restartCount": 2, "state": {"terminated": {"reason": "OOMKilled"}}}
            ],
            "containerStatuses": [
                {
                    "restartCount": 4,
                    "state": {"waiting": {"reason": "CrashLoopBackOff", "message": "private"}},
                },
                {"restartCount": 0, "state": {"waiting": {"reason": "private"}}},
            ],
        },
    }
    reasons = ["CrashLoopBackOff", "OOMKilled", "PodFailed", "Unschedulable"]
    assert report(deployment(), POD, failed)["workloads"]["jobs"] == {
        **REPORT,
        "state": "degraded",
        "reasons": reasons,
        "pods": [
            {
                "name": "jobs-a",
                "phase": "Failed",
                "ready": False,
                "restarts": 6,
                "reasons": reasons,
            },
            HEALTHY,
        ],
    }


def test_recovered() -> None:
    recovered = {
        **POD,
        "status": {
            **POD["status"],
            "conditions": [
                READY,
                {"type": "PodScheduled", "status": "True"},
                {"type": "Other", "status": "False"},
            ],
            "containerStatuses": [
                {
                    "restartCount": 1,
                    "state": {"running": {}},
                    "lastState": {"terminated": {"reason": "OOMKilled"}},
                }
            ],
        },
    }
    assert report(deployment(), recovered)["workloads"]["jobs"] == {
        **REPORT,
        "pods": [{**HEALTHY, "restarts": 1}],
    }


DEADLINE = {"type": "Progressing", "status": "False", "reason": "ProgressDeadlineExceeded"}
FAILURE = {"type": "ReplicaFailure", "status": "True", "reason": "FailedCreate"}


def test_controller_failures() -> None:
    conditions = [FAILURE, DEADLINE]
    assert report(deployment(conditions=conditions), POD)["workloads"]["jobs"] == {
        **REPORT,
        "state": "degraded",
        "reasons": ["ProgressDeadlineExceeded", "ReplicaFailure"],
    }
    assert (
        report(deployment(conditions=conditions, observedGeneration=2), POD)["state"]
        == "progressing"
    )
    ignored = [
        {**FAILURE, "status": "False"},
        {**DEADLINE, "type": "Other"},
        {**DEADLINE, "status": "True"},
        {**DEADLINE, "reason": "other"},
    ]
    assert report(deployment(conditions=ignored), POD)["state"] == "ready"


def test_worst_state() -> None:
    spec = ApplicationConfig.model_validate(config())
    spec.workloads["other"] = spec.workloads["jobs"]
    assert report(deployment(), POD, spec=spec)["state"] == "degraded"
    other = manifests(spec, "pay-dev", "owner")["Deployment", "other"]
    assert report(deployment(), POD, other, spec=spec)["state"] == "progressing"


def test_invalid_snapshot() -> None:
    with pytest.raises(NamespaceUnavailable, match="^$"):
        report({"kind": "Pod"})


def test_kubernetes_omitted_lists_and_different_image() -> None:
    obj = manifests(CONFIG, "pay-dev", "owner")["Deployment", "jobs"]
    observed = {**deployment(), "spec": obj["spec"]}
    container = obj["spec"]["template"]["spec"]["containers"][0]
    del container["env"], container["ports"], container["command"]
    assert report(observed, POD)["state"] == "ready"
    container["image"] = "example/jobs:previous"
    assert report(observed, POD)["workloads"]["jobs"]["reasons"] == ["SpecMismatch"]
