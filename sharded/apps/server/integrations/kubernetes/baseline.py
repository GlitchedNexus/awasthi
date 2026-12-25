"""Reconcile the resources required before a namespace can host workloads."""

import json
from dataclasses import dataclass
from typing import Any

from integrations.kubernetes.client import (
    ClusterClient,
    NamespaceUnavailable,
    OwnershipConflict,
)
from integrations.kubernetes.namespaces import ensure_namespace


@dataclass(frozen=True)
class Resource:
    api_version: str
    kind: str
    name: str
    field: str
    value: object


def _quantity(value: int, base: int, units: tuple[str, ...]) -> str:
    """Match Kubernetes' largest exact suffix to avoid patching unchanged quotas."""
    for unit in units:
        if value % base:
            return f"{value}{unit}"
        value //= base
    raise ValueError("Quantity outside supported range")


def _baseline(max_pods: int, cpu_millicores: int, memory_mib: int) -> tuple[Resource, ...]:
    return (
        Resource(
            "networking.k8s.io/v1",
            "NetworkPolicy",
            "sharded-ingress",
            "spec",
            {
                "podSelector": {},
                "policyTypes": ["Ingress"],
                "ingress": [{"from": [{"podSelector": {}}]}],
            },
        ),
        Resource(
            "v1",
            "ResourceQuota",
            "sharded-quota",
            "spec",
            {
                "hard": {
                    "pods": _quantity(max_pods, 1000, ("", "k", "M", "G")),
                    "limits.cpu": _quantity(cpu_millicores, 1000, ("m", "", "k", "M")),
                    "limits.memory": _quantity(memory_mib, 1024, ("Mi", "Gi", "Ti", "Pi")),
                }
            },
        ),
        Resource("v1", "ServiceAccount", "sharded-workload", "automountServiceAccountToken", False),
    )


def _owned(
    output: bytes, resource: Resource, namespace: str, labels: dict[str, str]
) -> dict[str, Any]:
    obj: dict[str, Any] = json.loads(output)
    metadata = obj["metadata"]
    if (
        obj["apiVersion"] != resource.api_version
        or obj["kind"] != resource.kind
        or metadata["namespace"] != namespace
        or metadata["name"] != resource.name
        or not labels.items() <= metadata.get("labels", {}).items()
    ):
        raise OwnershipConflict
    if metadata.get("deletionTimestamp"):
        raise NamespaceUnavailable
    return obj


def _ensure_resource(
    client: ClusterClient, namespace: str, labels: dict[str, str], resource: Resource
) -> None:
    current = client.read(resource.kind, resource.name, namespace=namespace)
    if not current:
        manifest = {
            "apiVersion": resource.api_version,
            "kind": resource.kind,
            "metadata": {"name": resource.name, "namespace": namespace, "labels": labels},
            resource.field: resource.value,
        }
        output = client.create(manifest, namespace=namespace)
    else:
        observed = _owned(current, resource, namespace, labels)
        if observed.get(resource.field) == resource.value:
            return
        # JSON Patch tests and changes are atomic. Refuse a changed or
        # recreated object even if its name still matches the earlier GET.
        metadata = observed["metadata"]
        patch = [
            {"op": "test", "path": "/metadata/uid", "value": metadata["uid"]},
            {
                "op": "test",
                "path": "/metadata/resourceVersion",
                "value": metadata["resourceVersion"],
            },
            {"op": "add", "path": f"/{resource.field}", "value": resource.value},
        ]
        output = client.patch(resource.kind, resource.name, namespace, patch)
    confirmed = _owned(output, resource, namespace, labels)
    if confirmed.get(resource.field) != resource.value:
        raise NamespaceUnavailable


def ensure_baseline(
    *,
    client: ClusterClient,
    name: str,
    labels: dict[str, str],
    max_pods: int,
    cpu_millicores: int,
    memory_mib: int,
) -> None:
    """Only touch namespaced resources after confirming the namespace owner."""
    ensure_namespace(client=client, name=name, labels=labels)
    try:
        for resource in _baseline(max_pods, cpu_millicores, memory_mib):
            _ensure_resource(client, name, labels, resource)
    except (ValueError, KeyError, TypeError, AttributeError) as exc:
        raise NamespaceUnavailable from exc
