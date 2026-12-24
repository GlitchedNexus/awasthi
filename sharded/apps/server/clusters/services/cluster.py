from django.core.exceptions import PermissionDenied
from django.utils import timezone

from clusters.models import Cluster, Health
from core.exceptions import ConflictError
from integrations import kubernetes
from users.models import User


def require_manager(actor: User) -> None:
    if not actor.has_perm("clusters.manage_clusters"):
        raise PermissionDenied("Only cluster managers can access clusters.")


def register_cluster(
    *, actor: User, code: str, name: str, provider: str, region: str = "", enabled: bool = True
) -> Cluster:
    require_manager(actor)
    cluster, created = Cluster.objects.get_or_create(
        code=code,
        defaults={"name": name, "provider": provider, "region": region, "enabled": enabled},
    )
    if not created:
        raise ConflictError("A cluster with this code already exists.", field="code")
    return cluster


def update_cluster(
    *,
    actor: User,
    cluster: Cluster,
    name: str | None = None,
    region: str | None = None,
    enabled: bool | None = None,
) -> Cluster:
    require_manager(actor)
    fields = ["updated_at"]
    if name is not None:
        cluster.name = name
        fields.append("name")
    if region is not None:
        cluster.region = region
        fields.append("region")
    if enabled is not None:
        cluster.enabled = enabled
        fields.append("enabled")
    cluster.save(update_fields=fields)
    return cluster


def check_cluster(*, actor: User, cluster: Cluster) -> Cluster:
    require_manager(actor)
    cluster.health = Health.READY if kubernetes.is_ready(cluster.code) else Health.FAILED
    cluster.checked_at = timezone.now()
    cluster.save(update_fields=["health", "checked_at", "updated_at"])
    return cluster
