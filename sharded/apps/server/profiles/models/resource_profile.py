import pgtrigger
from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import Q

from core.history import track_history
from core.models import TimeStampedModel
from core.validators import DNS_LABEL_MAX_LENGTH, DNS_LABEL_PATTERN, validate_dns_label

DEFAULT_PROFILE = "small"


@track_history()
class ResourceProfile(TimeStampedModel):
    """Shared namespace quota. The code is a stable key across clusters."""

    code = models.CharField(
        primary_key=True, max_length=DNS_LABEL_MAX_LENGTH, validators=[validate_dns_label]
    )
    max_pods = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    cpu_millicores = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    memory_mib = models.PositiveIntegerField(validators=[MinValueValidator(1)])

    class Meta:
        ordering = ["max_pods", "code"]
        constraints = [
            models.CheckConstraint(
                condition=Q(code__regex=DNS_LABEL_PATTERN), name="profiles_code_format"
            ),
            models.CheckConstraint(
                condition=Q(max_pods__gt=0, cpu_millicores__gt=0, memory_mib__gt=0),
                name="profiles_positive_limits",
            ),
        ]
        triggers = [pgtrigger.ReadOnly(name="profiles_code_immutable", fields=["code"])]

    def __str__(self) -> str:
        return self.code
