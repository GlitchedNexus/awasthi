import pgtrigger
from django.db import models
from django.db.models import Q

from clusters.models import Cluster
from core.history import track_history
from core.models import TimeStampedModel
from core.validators import DNS_LABEL_MAX_LENGTH, DNS_LABEL_PATTERN, validate_dns_label
from environments.models.environment import Environment
from profiles.models import DEFAULT_PROFILE, ResourceProfile
from registry.models import validate_code_not_reserved


@track_history()
class Placement(TimeStampedModel):
    """A namespace reservation on a specific cluster."""

    environment = models.ForeignKey(
        Environment, on_delete=models.PROTECT, related_name="placements"
    )
    cluster = models.ForeignKey(Cluster, on_delete=models.PROTECT, related_name="placements")
    profile = models.ForeignKey(
        ResourceProfile,
        on_delete=models.PROTECT,
        default=DEFAULT_PROFILE,
        related_name="placements",
    )
    namespace = models.CharField(
        max_length=DNS_LABEL_MAX_LENGTH, validators=[validate_dns_label, validate_code_not_reserved]
    )

    class Meta:
        ordering = ["cluster__code"]
        constraints = [
            models.UniqueConstraint(
                fields=["environment", "cluster"], name="environments_placement_target_unique"
            ),
            models.UniqueConstraint(
                fields=["cluster", "namespace"], name="environments_placement_namespace_unique"
            ),
            models.CheckConstraint(
                condition=Q(namespace__regex=DNS_LABEL_PATTERN)
                & ~Q(namespace__startswith="kube-")
                & ~Q(namespace="default"),
                name="environments_placement_namespace_valid",
            ),
        ]
        triggers = [
            pgtrigger.ReadOnly(
                name="environments_placement_identity",
                fields=["environment", "cluster", "namespace"],
            )
        ]

    def __str__(self) -> str:
        return f"{self.cluster.code}/{self.namespace}"
