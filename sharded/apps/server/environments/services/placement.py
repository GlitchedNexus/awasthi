from django.db import transaction

from clusters.models import Cluster
from clusters.services import require_manager
from core.exceptions import ConflictError, NotFoundError
from environments.models import Environment, Placement
from environments.services.environment import lock_approved_application
from users.models import User


@transaction.atomic
def create_placement(*, environment: Environment, cluster_code: str, actor: User) -> Placement:
    require_manager(actor)
    lock_approved_application(application=environment.application)
    # Lock the cluster after the application. This serializes reservations even
    # when two distinct app/environment pairs derive the same namespace.
    try:
        cluster = Cluster.objects.select_for_update().get(code=cluster_code)
    except Cluster.DoesNotExist as exc:
        raise NotFoundError("Unknown cluster.", field="cluster") from exc
    if not cluster.enabled:
        raise ConflictError("This cluster is disabled.", field="cluster")
    if Placement.objects.filter(cluster=cluster, namespace=environment.namespace).exists():
        raise ConflictError("This namespace is already reserved on the cluster.", field="cluster")
    return Placement.objects.create(
        environment=environment, cluster=cluster, namespace=environment.namespace
    )
