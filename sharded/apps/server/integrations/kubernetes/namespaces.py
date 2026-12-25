"""Create-only Kubernetes namespace operations using trusted server contexts."""

import json

from integrations.kubernetes.client import ClusterClient, NamespaceUnavailable, OwnershipConflict


def ensure_namespace(*, client: ClusterClient, name: str, labels: dict[str, str]) -> None:
    output = client.read("Namespace", name)
    if not output:
        manifest = {
            "apiVersion": "v1",
            "kind": "Namespace",
            "metadata": {"name": name, "labels": labels},
        }
        output = client.create(manifest)
    try:
        namespace = json.loads(output)
        metadata = namespace["metadata"]
        if metadata["name"] != name or not labels.items() <= metadata.get("labels", {}).items():
            raise OwnershipConflict
        if metadata.get("deletionTimestamp") or namespace["status"]["phase"] != "Active":
            raise NamespaceUnavailable
    except (ValueError, KeyError, TypeError, AttributeError) as exc:
        raise NamespaceUnavailable from exc
