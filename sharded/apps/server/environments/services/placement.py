from django.db import transaction

from clusters.models import Cluster
from clusters.services import require_manager
from core.exceptions import ConflictError, NotFoundError
from environments.models import Environment, Placement
from environments.services.environment import lock_approved_application
from profiles.models import DEFAULT_PROFILE, ResourceProfile
from users.models import User


@transaction.atomic
def create_placement(
    *, environment: Environment, cluster_code: str, actor: User, profile_code: str = DEFAULT_PROFILE
) -> Placement:
    require_manager(actor)
    lock_approved_application(application=environment.application)
    cluster = _lock_enabled_cluster(cluster_code)
    if Placement.objects.filter(cluster=cluster, namespace=environment.namespace).exists():
        raise ConflictError("This namespace is already reserved on the cluster.", field="cluster")
    return Placement.objects.create(
        environment=environment,
        cluster=cluster,
        namespace=environment.namespace,
        profile=_profile(profile_code),
    )


@transaction.atomic
def assign_profile(*, placement: Placement, profile_code: str, actor: User) -> Placement:
    require_manager(actor)
    lock_approved_application(application=placement.environment.application)
    _lock_enabled_cluster(placement.cluster.code)
    placement.profile = _profile(profile_code)
    placement.save(update_fields=["profile", "updated_at"])
    return placement


def _profile(code: str) -> ResourceProfile:
    try:
        return ResourceProfile.objects.get(code=code)
    except ResourceProfile.DoesNotExist as exc:
        raise NotFoundError("Unknown resource profile.", field="profile") from exc


def _lock_enabled_cluster(cluster_code: str) -> Cluster:
    # Lock the cluster after the application. This serializes reservations even
    # when two distinct app/environment pairs derive the same namespace.
    try:
        cluster = Cluster.objects.select_for_update().get(code=cluster_code)
    except Cluster.DoesNotExist as exc:
        raise NotFoundError("Unknown cluster.", field="cluster") from exc
    if not cluster.enabled:
        raise ConflictError("This cluster is disabled.", field="cluster")
    return cluster
