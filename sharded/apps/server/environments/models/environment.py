import pgtrigger
from django.db import models
from django.db.models import Q

from core.history import track_history
from core.models import TimeStampedModel
from core.validators import DNS_LABEL_MAX_LENGTH, DNS_LABEL_PATTERN, validate_dns_label
from registry.models import Application
from registry.models.application import CODE_MAX_LENGTH

# Reserve room for the longest application code and the separating hyphen.
ENVIRONMENT_CODE_LENGTH = DNS_LABEL_MAX_LENGTH - CODE_MAX_LENGTH - 1


@track_history()
class Environment(TimeStampedModel):
    """A logical stage of one application, independent of cluster selection."""

    application = models.ForeignKey(
        Application, on_delete=models.PROTECT, related_name="environments"
    )
    code = models.CharField(max_length=ENVIRONMENT_CODE_LENGTH, validators=[validate_dns_label])

    class Meta:
        ordering = ["code"]
        constraints = [
            models.UniqueConstraint(
                fields=["application", "code"], name="environments_environment_app_code_unique"
            ),
            models.CheckConstraint(
                condition=Q(code__regex=DNS_LABEL_PATTERN),
                name="environments_environment_code_format",
            ),
        ]
        triggers = [
            pgtrigger.ReadOnly(
                name="environments_environment_identity", fields=["application", "code"]
            )
        ]

    @property
    def namespace(self) -> str:
        return f"{self.application.code}-{self.code}"

    def __str__(self) -> str:
        return self.namespace
