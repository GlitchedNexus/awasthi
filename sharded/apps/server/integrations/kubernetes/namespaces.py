"""Create-only Kubernetes namespace operations using trusted server contexts."""

import json
import shutil
import subprocess


class NamespaceUnavailable(Exception):
    """The API could not confirm the namespace is active."""


class OwnershipConflict(Exception):
    """The existing namespace cannot be identified as ours."""


def run_kubectl(context: str, *args: str, payload: bytes = b"") -> bytes:
    executable = shutil.which("kubectl")
    if executable is None:
        raise NamespaceUnavailable
    try:
        return subprocess.run(  # noqa: S603 - fixed operations and explicit context, no shell
            [executable, f"--context={context}", "--request-timeout=5s", *args],
            input=payload,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            timeout=8,
            check=True,
        ).stdout
    except (OSError, subprocess.SubprocessError) as exc:
        raise NamespaceUnavailable from exc


def ensure_namespace(*, context: str, name: str, labels: dict[str, str]) -> None:
    """Only create on a successful, empty lookup. Never apply over another owner."""
    output = run_kubectl(context, "get", "namespace", name, "--ignore-not-found", "-o", "json")
    if not output:
        manifest = {
            "apiVersion": "v1",
            "kind": "Namespace",
            "metadata": {"name": name, "labels": labels},
        }
        output = run_kubectl(
            context,
            "create",
            "--raw=/api/v1/namespaces",
            "-f",
            "-",
            payload=json.dumps(manifest).encode(),
        )
    try:
        namespace = json.loads(output)
        metadata = namespace["metadata"]
        if metadata["name"] != name or not labels.items() <= metadata.get("labels", {}).items():
            raise OwnershipConflict
        if metadata.get("deletionTimestamp") or namespace["status"]["phase"] != "Active":
            raise NamespaceUnavailable
    except (ValueError, KeyError, TypeError, AttributeError) as exc:
        raise NamespaceUnavailable from exc
