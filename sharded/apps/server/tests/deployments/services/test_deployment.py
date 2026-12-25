from collections.abc import Iterator
from unittest.mock import Mock, patch

import pytest
from django.apps import apps
from django.db import IntegrityError, transaction
from django.utils import timezone
from pytest_django import DjangoAssertNumQueries

from core.exceptions import ConflictError
from deployments.models import Deployment, DeploymentStatus
from deployments.schemas import ApplicationConfig
from deployments.services import reconcile_deployments
from deployments.services.deployment import _check_target
from integrations.kubernetes.client import ClusterClient, NamespaceUnavailable, OwnershipConflict
from provisioning.models import NamespaceStatus
from registry.models import ApplicationStatus
from tests.deployments.factories import ConfigRevisionFactory, DeploymentFactory, config
from tests.provisioning.factories import NamespaceFactory

pytestmark = pytest.mark.django_db
MODULE = "deployments.services.deployment."


@pytest.fixture(autouse=True)
def observe() -> Iterator[Mock]:
    with (
        patch("integrations.kubernetes.client.config.new_client_from_config"),
        patch(MODULE + "observe_rollout", return_value={"state": "ready"}) as mock,
    ):
        yield mock


def test_invalid_status() -> None:
    with (
        pytest.raises(IntegrityError, match="deployments_deployment_status_valid"),
        transaction.atomic(),
    ):
        DeploymentFactory.create(status="oops")


def test_invalid_revision() -> None:
    target = DeploymentFactory.create()
    with pytest.raises(
        ConflictError, match="^Revision and placement must belong to the same application\\.$"
    ):
        _check_target(target.placement, ConfigRevisionFactory.create())
    spec = config()
    spec["workloads"]["1web"] = {
        **spec["workloads"].pop("jobs"),
        "type": "web",
        "ports": [{"name": "http", "containerPort": 80}],
    }
    target.revision.config = spec
    with pytest.raises(
        ConflictError, match="^Web workload names must start with a letter\\.$"
    ) as caught:
        _check_target(target.placement, target.revision)
    assert caught.value.field == "revision"


@pytest.mark.parametrize(
    ("status", "enabled", "reason"),
    [
        (ApplicationStatus.SUSPENDED, True, "ApplicationNotApproved"),
        (ApplicationStatus.APPROVED, False, "This cluster is disabled."),
    ],
)
def test_recheck(status: ApplicationStatus, enabled: bool, reason: str) -> None:
    target = DeploymentFactory.create(
        placement__environment__application__status=status, placement__cluster__enabled=enabled
    )
    with patch(MODULE + "reconcile_namespace") as ensure:
        assert reconcile_deployments() == {"blocked": 1}
    ensure.assert_not_called()
    target.refresh_from_db()
    assert target.rollout == {"state": "unknown", "reason": reason}


@pytest.mark.parametrize(
    ("state", "result"),
    [
        (NamespaceStatus.CONFLICT, "conflict"),
        (NamespaceStatus.FAILED, "failed"),
        (NamespaceStatus.PAUSED, "blocked"),
    ],
)
def test_namespace(state: NamespaceStatus, result: str) -> None:
    target = DeploymentFactory.create()
    with (
        patch(MODULE + "reconcile_namespace", return_value=state) as ensure,
        patch(MODULE + "apply_workloads") as apply,
    ):
        assert reconcile_deployments() == {result: 1}
    kube = ensure.call_args.kwargs["client"]
    assert kube.context == target.placement.cluster.code
    ensure.assert_called_once_with(placement_id=target.placement.pk, client=kube)
    apply.assert_not_called()
    target.refresh_from_db()
    assert target.status == result
    assert target.rollout == {"state": "unknown", "reason": f"Namespace{state.capitalize()}"}


def test_replaced_request() -> None:
    target = DeploymentFactory.create()

    def supersede(*, placement_id: int, client: ClusterClient) -> NamespaceStatus:
        Deployment.objects.filter(placement_id=placement_id).update(updated_at=timezone.now())
        return NamespaceStatus.READY

    with (
        patch(MODULE + "reconcile_namespace", side_effect=supersede),
        patch(MODULE + "apply_workloads") as apply,
    ):
        assert reconcile_deployments() == {"queued": 1}
    apply.assert_not_called()
    target.refresh_from_db()
    assert target.status == DeploymentStatus.QUEUED


def test_independent_results(observe: Mock) -> None:
    first = DeploymentFactory.create()
    second = DeploymentFactory.create()
    third = DeploymentFactory.create()
    NamespaceFactory.create(placement=first.placement)
    NamespaceFactory.create(placement=second.placement)
    record = NamespaceFactory.create(placement=third.placement)
    with (
        patch(MODULE + "reconcile_namespace", return_value=NamespaceStatus.READY) as ensure,
        patch(
            MODULE + "apply_workloads", side_effect=[OwnershipConflict, NamespaceUnavailable, None]
        ) as apply,
    ):
        assert reconcile_deployments() == {"conflict": 1, "failed": 1, "applied": 1}
    assert list(Deployment.objects.values_list("status", flat=True)) == [
        "conflict",
        "failed",
        "applied",
    ]
    assert list(Deployment.objects.values_list("rollout", flat=True)) == [
        {"state": "unknown", "reason": "OwnershipConflict"},
        {"state": "unknown", "reason": "ApplyFailed"},
        {"state": "ready"},
    ]
    assert ensure.call_args.kwargs["client"] is apply.call_args.kwargs["client"]
    observe.assert_called_once_with(**apply.call_args.kwargs)
    kube = apply.call_args.kwargs["client"]
    assert kube.context == third.placement.cluster.code
    apply.assert_called_with(
        client=kube,
        namespace=third.placement.namespace,
        owner=str(record.owner_id),
        config=ApplicationConfig.model_validate(config()),
    )


def test_query_budget(django_assert_num_queries: DjangoAssertNumQueries) -> None:
    target = DeploymentFactory.create()
    NamespaceFactory.create(placement=target.placement)
    previous = target.updated_at
    with (
        patch(MODULE + "reconcile_namespace", return_value=NamespaceStatus.READY),
        patch(MODULE + "apply_workloads"),
        django_assert_num_queries(5),
    ):
        assert reconcile_deployments() == {"applied": 1}
    target.refresh_from_db()
    assert target.updated_at > previous


def test_unchanged_timestamp_on_other_target() -> None:
    first = DeploymentFactory.create()
    second = DeploymentFactory.create()
    Deployment.objects.filter(pk=second.pk).update(updated_at=first.updated_at)
    with patch(
        MODULE + "reconcile_namespace",
        side_effect=[NamespaceStatus.CONFLICT, NamespaceStatus.FAILED],
    ):
        assert reconcile_deployments() == {"conflict": 1, "failed": 1}
    assert list(Deployment.objects.values_list("status", flat=True)) == ["conflict", "failed"]


def test_exact_capacity_and_error() -> None:
    target = DeploymentFactory.create()
    job = target.revision.config["workloads"]["jobs"]
    job.update(replicas=10, limits={"cpu_millicores": 200, "memory_mib": 12})
    assert _check_target(target.placement, target.revision).workloads["jobs"].replicas == 10
    job["replicas"] = 11
    with pytest.raises(
        ConflictError, match="^Requested replicas exceed the placement quota\\.$"
    ) as caught:
        _check_target(target.placement, target.revision)
    assert caught.value.field == "revision"


def test_superseded_request_with_another_matching_timestamp() -> None:
    first = DeploymentFactory.create()
    second = DeploymentFactory.create()
    Deployment.objects.filter(pk=second.pk).update(updated_at=first.updated_at)

    def supersede(*, placement_id: int, client: ClusterClient) -> NamespaceStatus:
        Deployment.objects.filter(placement_id=placement_id).update(
            updated_at=timezone.now(), status=DeploymentStatus.APPLIED
        )
        return NamespaceStatus.READY

    with (
        patch(MODULE + "reconcile_namespace", side_effect=supersede),
        patch(MODULE + "apply_workloads") as apply,
    ):
        assert reconcile_deployments() == {"queued": 2}
    apply.assert_not_called()
    assert list(Deployment.objects.values_list("status", flat=True)) == ["applied", "applied"]


def test_observation_recovery(observe: Mock) -> None:
    target = DeploymentFactory.create()
    NamespaceFactory.create(placement=target.placement)
    observe.side_effect = [NamespaceUnavailable("private"), {"state": "ready"}, {"state": "ready"}]
    with (
        patch(MODULE + "reconcile_namespace", return_value=NamespaceStatus.READY),
        patch(MODULE + "apply_workloads"),
    ):
        assert reconcile_deployments() == {"applied": 1}
        target.refresh_from_db()
        assert target.rollout == {"state": "unknown", "reason": "ObservationUnavailable"}
        assert reconcile_deployments() == reconcile_deployments() == {"applied": 1}
    events = apps.get_model("deployments", "DeploymentEvent")
    assert list(events.objects.order_by("pgh_id").values_list("rollout", flat=True)) == [
        {},
        target.rollout,
        {"state": "ready"},
    ]


def test_invalid_snapshot() -> None:
    target = DeploymentFactory.create(revision__config={**config(), "workloads": {"jobs": {}}})
    assert reconcile_deployments() == {"blocked": 1}
    target.refresh_from_db()
    assert target.rollout == {"state": "unknown", "reason": "InvalidRevision"}
