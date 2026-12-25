import json
from unittest.mock import Mock, call

import pytest

from integrations.kubernetes.client import ClusterClient, NamespaceUnavailable, OwnershipConflict
from integrations.kubernetes.namespaces import ensure_namespace

LABELS = {"sharded.io/owner-id": "test-owner"}
META = {"name": "pay-dev", "labels": LABELS}
ACTIVE = {"phase": "Active"}
RESPONSE = json.dumps({"metadata": META, "status": ACTIVE}).encode()
GET = call.read("Namespace", "pay-dev")


def ensure(kube: Mock) -> None:
    ensure_namespace(client=kube, name="pay-dev", labels=LABELS)


def test_create_only_when_missing() -> None:
    kube = Mock(spec=ClusterClient)
    kube.read.return_value = b""
    kube.create.return_value = RESPONSE
    ensure(kube)
    assert kube.mock_calls == [
        GET,
        call.create({"apiVersion": "v1", "kind": "Namespace", "metadata": META}),
    ]


@pytest.mark.parametrize("labels", [LABELS, {**LABELS, "extra": "label"}])
def test_existing(labels: dict[str, str]) -> None:
    data = json.dumps({"metadata": {**META, "labels": labels}, "status": ACTIVE}).encode()
    kube = Mock(spec=ClusterClient)
    kube.read.return_value = data
    ensure(kube)
    assert kube.mock_calls == [GET]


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
    kube = Mock(spec=ClusterClient)
    kube.read.return_value = data
    with pytest.raises(OwnershipConflict):
        ensure(kube)
    assert kube.mock_calls == [GET]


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
    kube = Mock(spec=ClusterClient)
    kube.read.return_value = data
    with pytest.raises(NamespaceUnavailable):
        ensure(kube)
    assert kube.mock_calls == [GET]
