from django.conf import settings
from django.db import models
from django.db.models import Q
from django.db.models.lookups import Exact

from core.history import append_only_triggers
from registry.models import Application


class ConfigRevision(models.Model):
    """The application configuration history itself. Never update or delete a snapshot."""

    application = models.ForeignKey(
        Application, on_delete=models.PROTECT, related_name="config_revisions"
    )
    number = models.PositiveIntegerField()
    config = models.JSONField()
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="config_revisions"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-number"]
        constraints = [
            models.UniqueConstraint(
                fields=["application", "number"], name="deployments_configrevision_number_unique"
            ),
            models.CheckConstraint(
                condition=Q(number__gt=0), name="deployments_configrevision_number_positive"
            ),
            models.CheckConstraint(
                condition=Q(
                    config__has_keys=["apiVersion", "kind", "workloads"],
                    config__workloads__isnull=False,
                )
                & Q(
                    Exact(
                        models.Func(
                            "config__workloads",
                            function="jsonb_typeof",
                            output_field=models.CharField(),
                        ),
                        models.Value("object"),
                    )
                )
                & ~Q(config__workloads={}),
                name="deployments_configrevision_config_shape",
            ),
        ]
        triggers = append_only_triggers("deployments_configrevision")

    def __str__(self) -> str:
        return f"{self.application.code} v{self.number}"
