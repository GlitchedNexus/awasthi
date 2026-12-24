import pytest
from django.db import DatabaseError, IntegrityError, transaction

from environments.models import Placement
from tests.clusters.factories import ClusterFactory
from tests.environments.factories import EnvironmentFactory, PlacementFactory

pytestmark = pytest.mark.django_db


def test_target_unique() -> None:
    target = PlacementFactory.create()
    with (
        pytest.raises(IntegrityError, match="environments_placement_target_unique"),
        transaction.atomic(),
    ):
        PlacementFactory.create(
            environment=target.environment, cluster=target.cluster, namespace="other"
        )


def test_namespace_unique() -> None:
    target = PlacementFactory.create()
    with (
        pytest.raises(IntegrityError, match="environments_placement_namespace_unique"),
        transaction.atomic(),
    ):
        PlacementFactory.create(cluster=target.cluster, namespace=target.namespace)


@pytest.mark.parametrize("name", ["default", "kube-other", "Invalid"])
def test_reserved_names(name: str) -> None:
    with (
        pytest.raises(IntegrityError, match="environments_placement_namespace_valid"),
        transaction.atomic(),
    ):
        PlacementFactory.create(namespace=name)


def test_fixed_namespace() -> None:
    target = PlacementFactory.create()
    with (
        pytest.raises(DatabaseError, match="environments_placement_identity"),
        transaction.atomic(),
    ):
        Placement.objects.filter(pk=target.pk).update(namespace="next")


def test_fixed_environment() -> None:
    target = PlacementFactory.create()
    other = EnvironmentFactory.create()
    with (
        pytest.raises(DatabaseError, match="environments_placement_identity"),
        transaction.atomic(),
    ):
        Placement.objects.filter(pk=target.pk).update(environment=other)


def test_fixed_cluster() -> None:
    target = PlacementFactory.create()
    other = ClusterFactory.create()
    with (
        pytest.raises(DatabaseError, match="environments_placement_identity"),
        transaction.atomic(),
    ):
        Placement.objects.filter(pk=target.pk).update(cluster=other)


def test_display() -> None:
    target = PlacementFactory.create(cluster__code="west", environment__application__code="pay")
    assert str(target) == "west/pay-dev"
