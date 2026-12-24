import uuid

import pytest
from django.db import DatabaseError, IntegrityError, transaction

from provisioning.models import Namespace
from tests.environments.factories import PlacementFactory
from tests.provisioning.factories import NamespaceFactory

pytestmark = pytest.mark.django_db


def test_identity() -> None:
    record = NamespaceFactory.create(
        placement__cluster__code="local", placement__environment__application__code="pay"
    )
    assert str(record) == "local/pay-dev"
    assert record.status == "pending"
    with (
        pytest.raises(IntegrityError, match="provisioning_namespace_owner_unique"),
        transaction.atomic(),
    ):
        NamespaceFactory.create(owner_id=record.owner_id)
    with (
        pytest.raises(DatabaseError, match="provisioning_namespace_identity"),
        transaction.atomic(),
    ):
        Namespace.objects.update(owner_id=uuid.uuid4())
    other = PlacementFactory.create()
    with (
        pytest.raises(DatabaseError, match="provisioning_namespace_identity"),
        transaction.atomic(),
    ):
        Namespace.objects.update(placement=other)


def test_unknown_state() -> None:
    with (
        pytest.raises(IntegrityError, match="provisioning_namespace_status_valid"),
        transaction.atomic(),
    ):
        NamespaceFactory.create(status="unknown")
