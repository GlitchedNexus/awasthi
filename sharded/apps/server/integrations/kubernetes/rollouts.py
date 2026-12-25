"""Read a namespace snapshot and retain only safe rollout diagnostics."""

from typing import Any, Literal

from pydantic import BaseModel, ValidationError

from deployments.schemas import ApplicationConfig
from integrations.kubernetes.namespaces import NamespaceUnavailable, run_kubectl
from integrations.kubernetes.workloads import manifests, matches_manifest

type Report = dict[str, Any]

_FAILURES = {
    "CrashLoopBackOff",
    "ImagePullBackOff",
    "ErrImagePull",
    "InvalidImageName",
    "CreateContainerConfigError",
    "CreateContainerError",
    "RunContainerError",
    "OOMKilled",
    "Error",
    "ContainerCannotRun",
}
_SEVERITY = ("ready", "progressing", "degraded")


class _Condition(BaseModel):
    type: str
    status: str
    reason: str = ""


class _State(BaseModel):
    reason: str = ""


class _Container(BaseModel):
    restartCount: int
    state: dict[str, _State]


class _Status(BaseModel):
    conditions: list[_Condition] = []
    phase: Literal["Pending", "Running", "Succeeded", "Failed", "Unknown"] = "Unknown"
    containerStatuses: list[_Container] = []
    initContainerStatuses: list[_Container] = []
    observedGeneration: int = 0
    replicas: int = 0
    updatedReplicas: int = 0
    readyReplicas: int = 0
    availableReplicas: int = 0


class _Metadata(BaseModel):
    namespace: str
    name: str
    labels: dict[str, str] = {}
    deletionTimestamp: str | None = None
    generation: int | None = None


class _Resource(BaseModel):
    kind: Literal["Deployment", "Pod"]
    metadata: _Metadata
    status: _Status = _Status()
    spec: dict[str, Any]


class _Snapshot(BaseModel):
    items: list[_Resource]


def _pod(resource: _Resource) -> Report:
    status = resource.status
    containers = status.initContainerStatuses + status.containerStatuses
    reasons = {state.reason for c in containers for state in c.state.values()} & _FAILURES
    ready = False
    for condition in status.conditions:
        if condition.type == "Ready":
            ready = condition.status == "True"
        if condition.type == "PodScheduled" and condition.status == "False":
            reasons.add("Unschedulable")
    if status.phase == "Failed":
        reasons.add("PodFailed")
    return {
        "name": resource.metadata.name,
        "phase": status.phase,
        "ready": status.phase == "Running" and ready,
        "restarts": sum(c.restartCount for c in containers),
        "reasons": sorted(reasons),
    }


def _workload(desired: Report, deployment: _Resource | None, pods: list[Report]) -> Report:
    count = desired["spec"]["replicas"]
    status = deployment.status if deployment else _Status()
    reasons = {reason for pod in pods for reason in pod["reasons"]}
    state = "progressing"
    if deployment is None:
        reasons.add("DeploymentMissing")
    elif not matches_manifest(deployment.spec, desired["spec"]):
        reasons.add("SpecMismatch")
    elif deployment.metadata.generation == status.observedGeneration:
        for condition in status.conditions:
            if condition.type == "ReplicaFailure" and condition.status == "True":
                reasons.add("ReplicaFailure")
            if (
                condition.type == "Progressing"
                and condition.status == "False"
                and condition.reason == "ProgressDeadlineExceeded"
            ):
                reasons.add("ProgressDeadlineExceeded")
        if (
            count
            == status.replicas
            == status.updatedReplicas
            == status.readyReplicas
            == status.availableReplicas
            == len(pods)
            and all(pod["ready"] for pod in pods)
        ):
            state = "ready"
    return {
        "state": "degraded" if reasons else state,
        "desired": count,
        "updated": status.updatedReplicas,
        "ready": status.readyReplicas,
        "available": status.availableReplicas,
        "reasons": sorted(reasons),
        "pods": sorted(pods, key=lambda pod: pod["name"]),
    }


def observe_rollout(
    *, context: str, namespace: str, owner: str, config: ApplicationConfig
) -> Report:
    raw = run_kubectl(
        context,
        "get",
        "deployments.apps,pods",
        "--namespace",
        namespace,
        "-l",
        f"sharded.io/owner-id={owner}",
        "-o",
        "json",
    )
    try:
        snapshot = _Snapshot.model_validate_json(raw)
    except ValidationError as exc:
        raise NamespaceUnavailable from exc

    desired = manifests(config, namespace, owner)
    deployments = {}
    pods: dict[str, list[Report]] = {name: [] for name in config.workloads}
    for item in snapshot.items:
        meta = item.metadata
        try:
            name = meta.labels["sharded.io/workload"]
            expected = desired["Deployment", name]["metadata"]
        except KeyError:
            continue
        if (
            meta.namespace != expected["namespace"]
            or meta.deletionTimestamp
            or not matches_manifest(meta.labels, expected["labels"])
        ):
            continue
        if item.kind == "Pod":
            pods[name].append(_pod(item))
        elif meta.name == name:
            deployments[name] = item

    workloads = {
        name: _workload(desired["Deployment", name], deployments.get(name), group)
        for name, group in pods.items()
    }
    state = max((w["state"] for w in workloads.values()), key=_SEVERITY.index)
    return {"state": state, "workloads": workloads}
