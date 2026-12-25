from collections.abc import Iterator
from unittest.mock import Mock, patch

import pytest
from django.utils import timezone
from pytest_django import DjangoAssertNumQueries

from integrations.kubernetes.client import NamespaceUnavailable, OwnershipConflict, cluster_client
from provisioning.models import Namespace, NamespaceStatus
from provisioning.services import reconcile_namespace, reconcile_namespaces
from registry.models import ApplicationStatus
from tests.environments.factories import PlacementFactory
from tests.provisioning.factories import NamespaceFactory

pytestmark = pytest.mark.django_db
ENSURE = "provisioning.services.namespace.ensure_baseline"


@pytest.fixture(autouse=True)
def sdk() -> Iterator[Mock]:
    with patch("integrations.kubernetes.client.config.new_client_from_config") as factory:
        yield factory


@pytest.mark.parametrize(
    ("enabled", "status", "namespace", "expected"),
    [
        (False, ApplicationStatus.APPROVED, "pay-dev", "paused"),
        (True, ApplicationStatus.SUSPENDED, "pay-dev", "paused"),
        (True, ApplicationStatus.DECOMMISSIONED, "pay-dev", "paused"),
        (True, ApplicationStatus.APPROVED, "other", "conflict"),
    ],
)
def test_blocked(enabled: bool, status: ApplicationStatus, namespace: str, expected: str) -> None:
    placement = PlacementFactory.create(
        cluster__enabled=enabled,
        environment__application__code="pay",
        environment__application__status=status,
        namespace=namespace,
    )
    with patch(ENSURE) as ensure:
        assert reconcile_namespace(placement_id=placement.pk) == expected
        ensure.assert_not_called()
    assert Namespace.objects.get().status == expected


def test_retry(django_assert_num_queries: DjangoAssertNumQueries) -> None:
    placement = PlacementFactory.create(cluster__code="east", environment__application__code="pay")
    with patch(ENSURE, side_effect=[NamespaceUnavailable, None]) as ensure:
        assert reconcile_namespace(placement_id=placement.pk) == NamespaceStatus.FAILED
        record = Namespace.objects.get()
        assert record.status == "failed"
        previous = record.updated_at
        with django_assert_num_queries(3):
            assert reconcile_namespace(placement_id=placement.pk) == NamespaceStatus.READY
        assert [c.kwargs["client"].context for c in ensure.call_args_list] == ["east", "east"]
        ensure.assert_called_with(
            client=ensure.call_args.kwargs["client"],
            name="pay-dev",
            max_pods=10,
            cpu_millicores=2000,
            memory_mib=2048,
            labels={
                "app.kubernetes.io/managed-by": "sharded",
                "sharded.io/application": "pay",
                "sharded.io/environment": "dev",
                "sharded.io/placement-id": str(placement.pk),
                "sharded.io/owner-id": str(record.owner_id),
            },
        )
    record.refresh_from_db()
    assert record.status == "ready"
    assert record.updated_at > previous


def test_independent_targets() -> None:
    first = PlacementFactory.create(cluster__code="west")
    second = PlacementFactory.create(cluster__code="east", environment=first.environment)
    third = PlacementFactory.create()
    with patch(ENSURE, side_effect=[OwnershipConflict, NamespaceUnavailable, None]):
        assert reconcile_namespaces() == {"conflict": 1, "failed": 1, "ready": 1}
    assert Namespace.objects.get(placement=first).status == "conflict"
    assert Namespace.objects.get(placement=second).status == "failed"
    assert Namespace.objects.get(placement=third).status == "ready"


def test_concurrent_result_preserved() -> None:
    record = NamespaceFactory.create()

    def other_worker(**kwargs: object) -> None:
        Namespace.objects.filter(pk=record.pk).update(status="conflict", updated_at=timezone.now())

    with patch(ENSURE, side_effect=other_worker):
        reconcile_namespace(placement_id=record.placement.pk)
    record.refresh_from_db()
    assert record.status == "conflict"


def test_matching_timestamps_do_not_mix_placements() -> None:
    target = NamespaceFactory.create()
    other = NamespaceFactory.create(status=NamespaceStatus.CONFLICT)
    Namespace.objects.filter(pk=other.pk).update(updated_at=target.updated_at)
    with patch(ENSURE):
        reconcile_namespace(placement_id=target.placement.pk)
    target.refresh_from_db()
    other.refresh_from_db()
    assert target.status == "ready"
    assert other.status == "conflict"


def test_shared_profile_limits_are_read_on_every_pass() -> None:
    from profiles.services import update_profile
    from tests.profiles.factories import ResourceProfileFactory
    from tests.users.factories import UserFactory

    actor = UserFactory.create(is_superuser=True)
    profile = ResourceProfileFactory.create()
    first = PlacementFactory.create(profile=profile)
    second = PlacementFactory.create(profile=profile, environment=first.environment)
    with patch(ENSURE) as ensure:
        reconcile_namespace(placement_id=first.pk)
        update_profile(actor=actor, profile=profile, cpu_millicores=350)
        reconcile_namespace(placement_id=first.pk)
        reconcile_namespace(placement_id=second.pk)
    assert [
        (c.kwargs["max_pods"], c.kwargs["cpu_millicores"], c.kwargs["memory_mib"])
        for c in ensure.call_args_list
    ] == [(3, 750, 512), (3, 350, 512), (3, 350, 512)]


def test_wrong_context() -> None:
    placement = PlacementFactory.create(cluster__code="east")
    with cluster_client("west") as kube, patch(ENSURE) as ensure:
        assert (
            reconcile_namespace(placement_id=placement.pk, client=kube) == NamespaceStatus.CONFLICT
        )
    ensure.assert_not_called()


def test_reuse_supplied_client(sdk: Mock) -> None:
    placement = PlacementFactory.create(cluster__code="east")
    with cluster_client("east") as kube, patch(ENSURE) as ensure:
        assert reconcile_namespace(placement_id=placement.pk, client=kube) == NamespaceStatus.READY
    assert ensure.call_args.kwargs["client"] is kube
    assert sdk.call_count == 1
