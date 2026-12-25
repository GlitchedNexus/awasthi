from collections import Counter
from contextlib import nullcontext

from django.utils import timezone

from environments.models import Placement
from integrations.kubernetes.baseline import ensure_baseline
from integrations.kubernetes.client import (
    ClusterClient,
    NamespaceUnavailable,
    OwnershipConflict,
    cluster_client,
)
from provisioning.models import Namespace, NamespaceStatus
from registry.models import ApplicationStatus


def reconcile_namespace(
    *, placement_id: int, client: ClusterClient | None = None
) -> NamespaceStatus:
    # Fetch fresh eligibility for each target. Persist the marker before any
    # external call so a retry can recognize a create whose response was lost.
    placement = Placement.objects.select_related(
        "environment__application", "cluster", "profile"
    ).get(pk=placement_id)
    record, _ = Namespace.objects.get_or_create(placement=placement)
    environment = placement.environment
    application = environment.application
    if not placement.cluster.enabled or application.status != ApplicationStatus.APPROVED:
        status = NamespaceStatus.PAUSED
    elif placement.namespace != environment.namespace:
        status = NamespaceStatus.CONFLICT
    else:
        try:
            scope = (
                cluster_client(placement.cluster.code) if client is None else nullcontext(client)
            )
            with scope as kube:
                if kube.context != placement.cluster.code:
                    raise OwnershipConflict
                ensure_baseline(
                    client=kube,
                    name=placement.namespace,
                    max_pods=placement.profile.max_pods,
                    cpu_millicores=placement.profile.cpu_millicores,
                    memory_mib=placement.profile.memory_mib,
                    labels={
                        "app.kubernetes.io/managed-by": "sharded",
                        "sharded.io/application": application.code,
                        "sharded.io/environment": environment.code,
                        "sharded.io/placement-id": str(placement.pk),
                        "sharded.io/owner-id": str(record.owner_id),
                    },
                )
        except OwnershipConflict:
            status = NamespaceStatus.CONFLICT
        except NamespaceUnavailable:
            status = NamespaceStatus.FAILED
        else:
            status = NamespaceStatus.READY

    # A concurrent worker may have reported a result since we started.
    # Do not hold database locks across Kubernetes calls.
    Namespace.objects.filter(pk=record.pk, updated_at=record.updated_at).update(
        status=status, updated_at=timezone.now()
    )
    return status


def reconcile_namespaces() -> Counter[NamespaceStatus]:
    ids = Placement.objects.order_by("pk").values_list("pk", flat=True)
    return Counter(reconcile_namespace(placement_id=pk) for pk in ids)
