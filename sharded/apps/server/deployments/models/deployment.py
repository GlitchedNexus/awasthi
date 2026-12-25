from django.conf import settings
from django.db import models

from core.history import track_history
from core.models import TimeStampedModel
from deployments.models.config_revision import ConfigRevision
from environments.models import Placement


class DeploymentStatus(models.TextChoices):
    QUEUED = "queued"
    BLOCKED = "blocked"
    CONFLICT = "conflict"
    FAILED = "failed"
    APPLIED = "applied"


@track_history()
class Deployment(TimeStampedModel):
    """The requested revision for one placement. History records changes of intent."""

    placement = models.OneToOneField(Placement, on_delete=models.PROTECT, related_name="deployment")
    revision = models.ForeignKey(
        ConfigRevision, on_delete=models.PROTECT, related_name="deployments"
    )
    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="deployment_requests"
    )
    rollout = models.JSONField(default=dict, blank=True)
    status = models.CharField(
        max_length=12, choices=DeploymentStatus, default=DeploymentStatus.QUEUED
    )

    class Meta:
        ordering = ["pk"]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(status__in=DeploymentStatus.values),
                name="deployments_deployment_status_valid",
            )
        ]

    def __str__(self) -> str:
        return f"{self.revision} on {self.placement}"
