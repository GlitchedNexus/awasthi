from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from approvals.models import Outcome
from approvals.models.approval_decision import outcomes_from
from registry.models import Application, ApplicationStatus
from registry.serializers import ApplicationSerializer


class ReviewQueueEntrySerializer(ApplicationSerializer):
    """An application waiting for the signed-in reviewer's decision."""

    outcomes = serializers.SerializerMethodField(
        help_text="The outcomes a decision on it may have now."
    )

    class Meta(ApplicationSerializer.Meta):
        fields = [*ApplicationSerializer.Meta.fields, "outcomes"]

    @extend_schema_field(serializers.ListField(child=serializers.ChoiceField(Outcome.choices)))
    def get_outcomes(self, application: Application) -> list[str]:
        return [outcome.value for outcome in outcomes_from(ApplicationStatus(application.status))]
