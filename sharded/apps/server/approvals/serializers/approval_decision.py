from typing import Any

from rest_framework import serializers

from approvals.models import ApprovalDecision, Outcome
from approvals.services import decide
from registry.models import Application
from registry.models.application import ApplicationQuerySet
from users.serializers import UserSerializer


class VisibleApplicationField(serializers.SlugRelatedField[Application]):
    """An application, by code, among those the signed-in user can see.

    A hidden application is "does not exist", like an unknown code.
    """

    def get_queryset(self) -> ApplicationQuerySet:
        return Application.objects.visible_to(self.context["request"].user)


class ApprovalDecisionSerializer(serializers.ModelSerializer[ApprovalDecision]):
    application = serializers.SlugRelatedField[Application](slug_field="code", read_only=True)
    decided_by = UserSerializer(read_only=True)

    class Meta:
        model = ApprovalDecision
        fields = ["id", "application", "outcome", "comment", "decided_by", "created_at"]


class ApprovalDecisionFilterSerializer(serializers.Serializer[dict[str, Any]]):
    """Query parameters for listing decisions."""

    application = serializers.CharField(required=False, help_text="The application's code.")
    outcome = serializers.ChoiceField(choices=Outcome.choices, required=False)


class ApprovalDecisionCreateSerializer(serializers.ModelSerializer[ApprovalDecision]):
    """Records a reviewer's decision, which moves the application to its new status."""

    application = VisibleApplicationField(slug_field="code", help_text="The application's code.")

    class Meta:
        model = ApprovalDecision
        fields = ["application", "outcome", "comment"]
        extra_kwargs = {
            "comment": {"help_text": "Why. Required unless the outcome is approve or reinstate."}
        }

    def create(self, validated_data: dict[str, Any]) -> ApprovalDecision:
        return decide(
            application=validated_data["application"],
            outcome=Outcome(validated_data["outcome"]),
            decided_by=self.context["request"].user,
            comment=validated_data.get("comment", ""),
        )

    def to_representation(self, instance: ApprovalDecision) -> dict[str, Any]:
        # pragma below: the output reads nothing from the context.
        return ApprovalDecisionSerializer(  # pragma: no mutate  # see above
            instance, context=self.context
        ).data
