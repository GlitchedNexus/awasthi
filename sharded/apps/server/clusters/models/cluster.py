import pgtrigger
from django.db import models
from django.db.models import Q

from core.history import track_history
from core.models import TimeStampedModel
from core.validators import DNS_LABEL_MAX_LENGTH, DNS_LABEL_PATTERN, validate_dns_label


class Health(models.TextChoices):
    UNKNOWN = "unknown"
    READY = "ready"
    FAILED = "failed"


@track_history()
class Cluster(TimeStampedModel):
    """A Kubernetes target. Its immutable code names a server-side kubeconfig context."""

    code = models.CharField(max_length=DNS_LABEL_MAX_LENGTH, validators=[validate_dns_label])
    name = models.CharField(max_length=100)
    provider = models.CharField(max_length=63, validators=[validate_dns_label])
    region = models.CharField(max_length=100, blank=True)
    enabled = models.BooleanField(default=True)
    health = models.CharField(max_length=10, choices=Health, default=Health.UNKNOWN)
    checked_at = models.DateTimeField(null=True)

    class Meta:
        ordering = ["code"]
        permissions = [("manage_clusters", "Can register, inspect and manage clusters")]
        constraints = [
            models.UniqueConstraint(fields=["code"], name="clusters_cluster_code_unique"),
            models.CheckConstraint(
                condition=Q(code__regex=DNS_LABEL_PATTERN), name="clusters_cluster_code_format"
            ),
            models.CheckConstraint(
                condition=Q(provider__regex=DNS_LABEL_PATTERN),
                name="clusters_cluster_provider_format",
            ),
            models.CheckConstraint(condition=~Q(name=""), name="clusters_cluster_name_not_empty"),
            models.CheckConstraint(
                condition=Q(health=Health.UNKNOWN, checked_at__isnull=True)
                | Q(health__in=[Health.READY, Health.FAILED], checked_at__isnull=False),
                name="clusters_cluster_health_valid",
            ),
        ]
        triggers = [pgtrigger.ReadOnly(name="clusters_cluster_code_immutable", fields=["code"])]

    def __str__(self) -> str:
        return self.code
