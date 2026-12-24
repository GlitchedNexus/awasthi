import json
import subprocess
from unittest.mock import Mock, call, patch

import pytest

from integrations.kubernetes.namespaces import (
    NamespaceUnavailable,
    OwnershipConflict,
    ensure_namespace,
)

LABELS = {"sharded.io/owner-id": "test-owner"}
META = {"name": "pay-dev", "labels": LABELS}
ACTIVE = {"phase": "Active"}
RESPONSE = json.dumps({"metadata": META, "status": ACTIVE}).encode()
BASE = ["/bin/kubectl", "--context=east", "--request-timeout=5s"]
GET = [*BASE, "get", "namespace", "pay-dev", "--ignore-not-found", "-o", "json"]
CREATE = [*BASE, "create", "--raw=/api/v1/namespaces", "-f", "-"]
OPTIONS = {"stdout": subprocess.PIPE, "stderr": subprocess.DEVNULL, "check": True, "timeout": 8}


def ensure() -> None:
    ensure_namespace(context="east", name="pay-dev", labels=LABELS)


def test_create_only_when_missing() -> None:
    payload = json.dumps({"apiVersion": "v1", "kind": "Namespace", "metadata": META}).encode()
    with (
        patch("shutil.which", return_value="/bin/kubectl") as which,
        patch("subprocess.run", side_effect=[Mock(stdout=b""), Mock(stdout=RESPONSE)]) as run,
    ):
        ensure()
    assert which.call_args_list == [call("kubectl"), call("kubectl")]
    assert run.call_args_list == [
        call(GET, input=b"", **OPTIONS),
        call(CREATE, input=payload, **OPTIONS),
    ]


@pytest.mark.parametrize("labels", [LABELS, {**LABELS, "extra": "label"}])
def test_existing(labels: dict[str, str]) -> None:
    data = json.dumps({"metadata": {**META, "labels": labels}, "status": ACTIVE}).encode()
    with (
        patch("shutil.which", return_value="/bin/kubectl"),
        patch("subprocess.run", return_value=Mock(stdout=data)) as run,
    ):
        ensure()
    assert run.call_args_list == [call(GET, input=b"", **OPTIONS)]


@pytest.mark.parametrize(
    "metadata",
    [
        {"name": "pay-dev"},
        {**META, "name": "other"},
        {**META, "labels": {"sharded.io/owner-id": "different"}},
    ],
)
def test_conflict(metadata: dict[str, object]) -> None:
    data = json.dumps({"metadata": metadata, "status": ACTIVE}).encode()
    with (
        patch("shutil.which", return_value="/bin/kubectl"),
        patch("subprocess.run", return_value=Mock(stdout=data)) as run,
        pytest.raises(OwnershipConflict),
    ):
        ensure()
    assert run.call_args_list == [call(GET, input=b"", **OPTIONS)]


@pytest.mark.parametrize(
    "data",
    [
        b"invalid",
        b"{}",
        b"null",
        json.dumps({"metadata": META, "status": {"phase": "Terminating"}}).encode(),
        json.dumps({"metadata": {**META, "deletionTimestamp": "now"}, "status": ACTIVE}).encode(),
    ],
)
def test_unconfirmed(data: bytes) -> None:
    with (
        patch("shutil.which", return_value="/bin/kubectl"),
        patch("subprocess.run", return_value=Mock(stdout=data)) as run,
        pytest.raises(NamespaceUnavailable),
    ):
        ensure()
    assert run.call_args_list == [call(GET, input=b"", **OPTIONS)]


@pytest.mark.parametrize(
    "error",
    [
        OSError(),
        subprocess.TimeoutExpired("kubectl", 8),
        subprocess.CalledProcessError(1, "kubectl"),
    ],
)
def test_failed_lookup_never_creates(error: Exception) -> None:
    with (
        patch("shutil.which", return_value="/bin/kubectl"),
        patch("subprocess.run", side_effect=error) as run,
        pytest.raises(NamespaceUnavailable),
    ):
        ensure()
    assert run.call_args_list == [call(GET, input=b"", **OPTIONS)]


def test_missing_binary() -> None:
    with patch("shutil.which", return_value=None), pytest.raises(NamespaceUnavailable):
        ensure()
