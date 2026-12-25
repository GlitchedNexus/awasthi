import uuid

import pgtrigger
from django.db import models

from core.history import track_history
from core.models import TimeStampedModel
from environments.models import Placement


class NamespaceStatus(models.TextChoices):
    PENDING = "pending"
    READY = "ready"
    PAUSED = "paused"
    CONFLICT = "conflict"
    FAILED = "failed"


@track_history()
class Namespace(TimeStampedModel):
    """Durable ownership and the latest observation of a reserved namespace."""

    placement = models.OneToOneField(
        Placement, on_delete=models.PROTECT, related_name="provisioning"
    )
    owner_id = models.UUIDField(default=uuid.uuid4, editable=False)
    status = models.CharField(
        max_length=10, choices=NamespaceStatus, default=NamespaceStatus.PENDING
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["owner_id"], name="provisioning_namespace_owner_unique"
            ),
            models.CheckConstraint(
                condition=models.Q(status__in=NamespaceStatus.values),
                name="provisioning_namespace_status_valid",
            ),
        ]
        triggers = [
            pgtrigger.ReadOnly(
                name="provisioning_namespace_identity", fields=["placement", "owner_id"]
            )
        ]

    def __str__(self) -> str:
        return str(self.placement)
