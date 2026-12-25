from collections import Counter

from django.core.exceptions import PermissionDenied
from django.db import transaction
from django.utils import timezone
from pydantic import ValidationError

from core.exceptions import ConflictError, NotFoundError
from deployments.models import ConfigRevision, Deployment, DeploymentStatus
from deployments.schemas import ApplicationConfig
from environments.models import Placement
from environments.services.environment import lock_approved_application
from integrations.kubernetes.client import NamespaceUnavailable, OwnershipConflict, cluster_client
from integrations.kubernetes.rollouts import Report, observe_rollout
from integrations.kubernetes.workloads import apply_workloads
from provisioning.models import NamespaceStatus
from provisioning.services import reconcile_namespace
from registry.models import Application, ApplicationStatus
from users.models import User


def _check_target(placement: Placement, revision: ConfigRevision) -> ApplicationConfig:
    if revision.application_id != placement.environment.application_id:
        raise ConflictError("Revision and placement must belong to the same application.")
    if not placement.cluster.enabled:
        raise ConflictError("This cluster is disabled.", field="cluster")
    config = ApplicationConfig.model_validate(revision.config)
    pods = cpu = memory = 0
    for name, workload in config.workloads.items():
        if workload.type == "web" and name[0].isdigit():
            raise ConflictError("Web workload names must start with a letter.", field="revision")
        pods += workload.replicas
        cpu += workload.replicas * workload.limits.cpu_millicores
        memory += workload.replicas * workload.limits.memory_mib
    profile = placement.profile
    if pods > profile.max_pods or cpu > profile.cpu_millicores or memory > profile.memory_mib:
        raise ConflictError("Requested replicas exceed the placement quota.", field="revision")
    return config


@transaction.atomic
def request_deployment(
    *, application: Application, actor: User, environment: str, cluster: str, revision: int
) -> Deployment:
    application = lock_approved_application(application=application)
    if not application.owner_team.can_be_managed_by(actor):
        raise PermissionDenied("Only managers of the owning team can deploy.")
    try:
        placement = Placement.objects.select_related("environment", "cluster", "profile").get(
            environment__application=application,
            environment__code=environment,
            cluster__code=cluster,
        )
    except Placement.DoesNotExist as exc:
        raise NotFoundError("Unknown placement.") from exc
    try:
        snapshot = ConfigRevision.objects.get(application=application, number=revision)
    except ConfigRevision.DoesNotExist as exc:
        raise NotFoundError("Unknown revision.", field="revision") from exc
    _check_target(placement, snapshot)
    deployment, _ = Deployment.objects.update_or_create(
        placement=placement,
        defaults={
            "revision": snapshot,
            "requested_by": actor,
            "status": DeploymentStatus.QUEUED,
            "rollout": {},
        },
    )
    return deployment


def _unknown(reason: str) -> Report:
    return {"state": "unknown", "reason": reason}


def _apply(target: Deployment) -> tuple[DeploymentStatus, Report]:
    placement = target.placement
    if placement.environment.application.status != ApplicationStatus.APPROVED:
        return DeploymentStatus.BLOCKED, _unknown("ApplicationNotApproved")
    try:
        config = _check_target(placement, target.revision)
        with cluster_client(placement.cluster.code) as kube:
            state = reconcile_namespace(placement_id=placement.pk, client=kube)
            if state != NamespaceStatus.READY:
                return (
                    DeploymentStatus(state)
                    if state in (NamespaceStatus.FAILED, NamespaceStatus.CONFLICT)
                    else DeploymentStatus.BLOCKED
                ), _unknown(f"Namespace{state.capitalize()}")
            # Namespace reconciliation can take several seconds. Recheck intent before writing.
            if not Deployment.objects.filter(pk=target.pk, updated_at=target.updated_at).exists():
                return DeploymentStatus.QUEUED, {}
            apply_workloads(
                client=kube,
                namespace=placement.namespace,
                owner=str(placement.provisioning.owner_id),
                config=config,
            )
            try:
                report = observe_rollout(
                    client=kube,
                    namespace=placement.namespace,
                    owner=str(placement.provisioning.owner_id),
                    config=config,
                )
            except NamespaceUnavailable:
                report = _unknown("ObservationUnavailable")
    except ConflictError as exc:
        return DeploymentStatus.BLOCKED, _unknown(exc.message)
    except ValidationError:
        return DeploymentStatus.BLOCKED, _unknown("InvalidRevision")
    except OwnershipConflict:
        return DeploymentStatus.CONFLICT, _unknown("OwnershipConflict")
    except NamespaceUnavailable:
        return DeploymentStatus.FAILED, _unknown("ApplyFailed")
    return DeploymentStatus.APPLIED, report


def reconcile_deployments() -> Counter[DeploymentStatus]:
    counts: Counter[DeploymentStatus] = Counter()
    for pk in Deployment.objects.values_list("pk", flat=True):
        target = Deployment.objects.select_related(
            "revision",
            "placement__environment__application",
            "placement__cluster",
            "placement__profile",
        ).get(pk=pk)
        status, report = _apply(target)
        Deployment.objects.filter(pk=pk, updated_at=target.updated_at).update(
            status=status, rollout=report, updated_at=timezone.now()
        )
        counts[status] += 1
    return counts
