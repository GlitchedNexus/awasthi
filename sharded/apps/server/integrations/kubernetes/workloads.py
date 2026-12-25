"""Render one application revision and reconcile only its owned objects."""

import json
from typing import Any

from deployments.schemas import ApplicationConfig
from integrations.kubernetes.baseline import _quantity
from integrations.kubernetes.namespaces import NamespaceUnavailable, OwnershipConflict, run_kubectl

type Object = dict[str, Any]
type Key = tuple[str, str]


def manifests(config: ApplicationConfig, namespace: str, owner: str) -> dict[Key, Object]:
    result = {}
    for name, workload in config.workloads.items():
        selector = {"sharded.io/owner-id": owner, "sharded.io/workload": name}
        labels = {**selector, "app.kubernetes.io/managed-by": "sharded"}
        metadata = {"name": name, "namespace": namespace, "labels": labels}
        limits = {
            "cpu": _quantity(workload.limits.cpu_millicores, 1000, ("m", "", "k", "M")),
            "memory": _quantity(workload.limits.memory_mib, 1024, ("Mi", "Gi", "Ti", "Pi")),
        }
        container: Object = {
            "name": name,
            "image": workload.image,
            "resources": {"limits": limits, "requests": limits},
            "env": [{"name": key, "value": value} for key, value in workload.env.items()]
            + [
                {
                    "name": key,
                    "valueFrom": {"secretKeyRef": {"name": ref.secretRef, "key": ref.key}},
                }
                for key, ref in workload.secrets.items()
            ],
            "ports": [port.model_dump() for port in workload.ports],
            "securityContext": {
                "allowPrivilegeEscalation": False,
                "capabilities": {"drop": ["ALL"]},
            },
        }
        container["command"] = workload.command
        result["Deployment", name] = {
            "apiVersion": "apps/v1",
            "kind": "Deployment",
            "metadata": metadata,
            "spec": {
                "replicas": workload.replicas,
                "selector": {"matchLabels": selector},
                "strategy": {
                    "type": "RollingUpdate",
                    "rollingUpdate": {"maxSurge": 0, "maxUnavailable": 1},
                },
                "template": {
                    "metadata": {"labels": labels},
                    "spec": {
                        "serviceAccountName": "sharded-workload",
                        "automountServiceAccountToken": False,
                        "containers": [container],
                    },
                },
            },
        }
        if workload.type == "web":
            result["Service", name] = {
                "apiVersion": "v1",
                "kind": "Service",
                "metadata": metadata,
                "spec": {
                    "type": "ClusterIP",
                    "selector": selector,
                    "ports": [
                        {
                            "name": port.name,
                            "port": port.containerPort,
                            "targetPort": port.containerPort,
                        }
                        for port in workload.ports
                    ],
                },
            }
    return result


def matches_manifest(current: Any, desired: Any) -> bool:
    """Compare managed fields, ignoring API defaults and omitted empty lists."""
    if isinstance(desired, dict) and isinstance(current, dict):
        return all(matches_manifest(current.get(key), value) for key, value in desired.items())
    if isinstance(desired, list):
        if current is None:
            return not desired
        return (
            isinstance(current, list)
            and len(current) == len(desired)
            and all(matches_manifest(current[index], item) for index, item in enumerate(desired))
        )
    return bool(current == desired)


def _patch(context: str, namespace: str, obj: Object, changes: Object) -> None:
    spec = obj["spec"]
    if all(
        matches_manifest(spec if path == "/spec" else spec.get(path.removeprefix("/spec/")), value)
        for path, value in changes.items()
    ):
        return
    metadata = obj["metadata"]
    operations = [
        {"op": "test", "path": "/metadata/uid", "value": metadata["uid"]},
        {"op": "test", "path": "/metadata/resourceVersion", "value": metadata["resourceVersion"]},
        *[{"op": "add", "path": path, "value": value} for path, value in changes.items()],
    ]
    run_kubectl(
        context,
        "patch",
        obj["kind"],
        metadata["name"],
        "--namespace",
        namespace,
        "--type=json",
        "--patch-file=/dev/stdin",
        "-o",
        "name",
        payload=json.dumps(operations).encode(),
    )


def apply_workloads(*, context: str, namespace: str, owner: str, config: ApplicationConfig) -> None:
    """Preflight ownership, retire removed workloads, then converge on desired resources."""
    desired = manifests(config, namespace, owner)
    raw = run_kubectl(
        context, "get", "deployments.apps,services", "--namespace", namespace, "-o", "json"
    )
    try:
        owned = {}
        for obj in json.loads(raw)["items"]:
            meta = obj["metadata"]
            name = meta["name"]
            key = (obj["kind"], name)
            labels = meta.get("labels", {})
            if (
                meta["namespace"] != namespace
                or labels.get("sharded.io/owner-id") != owner
                or labels.get("sharded.io/workload") != name
                or labels.get("app.kubernetes.io/managed-by") != "sharded"
            ):
                if key in desired:
                    raise OwnershipConflict
                continue
            if meta.get("deletionTimestamp"):
                raise NamespaceUnavailable
            owned[key] = obj

        # Keep rollback possible without deleting resources. Removed Services
        # select no managed pods, even when a web workload becomes a worker.
        for key in owned.keys() - desired.keys():
            if key[0] == "Deployment":
                _patch(context, namespace, owned[key], {"/spec/replicas": 0})
            else:
                _patch(
                    context,
                    namespace,
                    owned[key],
                    {"/spec/selector": {"sharded.io/retired": owner}},
                )

        for key, manifest in desired.items():
            if key not in owned:
                run_kubectl(
                    context,
                    "create",
                    "--namespace",
                    namespace,
                    "-f",
                    "-",
                    "-o",
                    "name",
                    payload=json.dumps(manifest).encode(),
                )
            elif key[0] == "Deployment":
                _patch(context, namespace, owned[key], {"/spec": manifest["spec"]})
            else:
                # Preserve the server-assigned cluster IP and IP family.
                _patch(
                    context,
                    namespace,
                    owned[key],
                    {f"/spec/{k}": v for k, v in manifest["spec"].items()},
                )
    except (ValueError, KeyError, TypeError, AttributeError) as exc:
        raise NamespaceUnavailable from exc
