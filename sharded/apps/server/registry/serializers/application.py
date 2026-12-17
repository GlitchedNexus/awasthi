from typing import Any

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from core.validators import validate_dns_label
from registry.models import (
    Application,
    ApplicationStatus,
    Criticality,
    validate_code_not_reserved,
)
from registry.models.application import TEAM_ACTIONS
from registry.services import create_application, update_application
from teams.models import Team
from users.models import User
from users.serializers import UserSerializer

# The code's own checks, without DRF's uniqueness check: a taken code is the
# service's 409 conflict rather than a 400.
CODE_VALIDATORS = [validate_dns_label, validate_code_not_reserved]


class ApplicationCanSerializer(serializers.Serializer[dict[str, bool]]):
    """What the signed-in user may do to an application now, as a manager of its team.

    The server still checks every request (and e.g. needs an active technical
    contact to submit).
    """

    edit = serializers.BooleanField(help_text="Change some details (see editable_fields).")
    submit = serializers.BooleanField(help_text="Send it for review.")
    withdraw = serializers.BooleanField(help_text="Take it back from review, to draft.")
    decommission = serializers.BooleanField(help_text="Retire it. Its code stays taken.")
    delete = serializers.BooleanField(help_text="Delete the draft.")


class ApplicationSerializer(serializers.ModelSerializer[Application]):
    owner_team = serializers.SlugRelatedField[Team](slug_field="slug", read_only=True)
    technical_contact = UserSerializer(read_only=True)
    can = serializers.SerializerMethodField()
    editable_fields = serializers.SerializerMethodField(
        help_text="The fields the signed-in user may change now; empty if none."
    )

    class Meta:
        model = Application
        fields = [
            "code",
            "name",
            "description",
            "owner_team",
            "technical_contact",
            "repository_url",
            "criticality",
            "status",
            "created_at",
            "updated_at",
            "can",
            "editable_fields",
        ]

    @extend_schema_field(ApplicationCanSerializer)
    def get_can(self, application: Application) -> dict[str, bool]:
        actions = application.team_actions() if self._manages(application) else frozenset()
        return {action: action in actions for action in TEAM_ACTIONS}

    def get_editable_fields(self, application: Application) -> list[str]:
        if not self._manages(application):
            return []
        return sorted(application.editable_fields())

    def _manages(self, application: Application) -> bool:
        # Lists annotate it in one query (Application.objects.with_can_manage);
        # an application a service just returned is a single object.
        can_manage: bool | None = getattr(application, "can_manage", None)
        if can_manage is None:
            can_manage = application.owner_team.can_be_managed_by(self.context["request"].user)
        return can_manage


class ApplicationFilterSerializer(serializers.Serializer[dict[str, Any]]):
    """Query parameters for listing applications."""

    status = serializers.ChoiceField(choices=ApplicationStatus.choices, required=False)
    owner_team = serializers.CharField(required=False, help_text="The owning team's slug.")
    criticality = serializers.ChoiceField(choices=Criticality.choices, required=False)
    needs_contact = serializers.BooleanField(
        required=False,
        help_text=(
            "Only open applications whose technical contact was deactivated or left "
            "the team: its managers should name a new one."
        ),
    )


class ApplicationCreateSerializer(serializers.ModelSerializer[Application]):
    """Registers a draft. The signed-in user must manage the owning team."""

    owner_team = serializers.SlugRelatedField[Team](
        slug_field="slug", queryset=Team.objects.all(), help_text="The owning team's slug."
    )
    technical_contact = serializers.SlugRelatedField[User](
        slug_field="username",
        queryset=User.objects.all(),
        help_text="Username of an active member of the owning team.",
    )

    class Meta:
        model = Application
        fields = [
            "code",
            "name",
            "description",
            "owner_team",
            "technical_contact",
            "repository_url",
            "criticality",
        ]
        extra_kwargs = {"code": {"validators": CODE_VALIDATORS}}

    def create(self, validated_data: dict[str, Any]) -> Application:
        return create_application(
            code=validated_data["code"],
            name=validated_data["name"],
            owner_team=validated_data["owner_team"],
            technical_contact=validated_data["technical_contact"],
            criticality=Criticality(validated_data["criticality"]),
            description=validated_data.get("description", ""),
            repository_url=validated_data.get("repository_url", ""),
            actor=self.context["request"].user,
        )

    def to_representation(self, instance: Application) -> dict[str, Any]:
        return ApplicationSerializer(instance, context=self.context).data


class ApplicationUpdateSerializer(serializers.ModelSerializer[Application]):
    """Changes details. Which fields may change depends on the status (``editable_fields``)."""

    technical_contact = serializers.SlugRelatedField[User](
        slug_field="username",
        queryset=User.objects.all(),
        help_text="Username of an active member of the owning team.",
    )

    class Meta:
        model = Application
        fields = [
            "code",
            "name",
            "description",
            "repository_url",
            "technical_contact",
            "criticality",
        ]
        extra_kwargs = {"code": {"validators": CODE_VALIDATORS}}

    def update(self, instance: Application, validated_data: dict[str, Any]) -> Application:
        criticality = validated_data.get("criticality")
        return update_application(
            application=instance,
            actor=self.context["request"].user,
            code=validated_data.get("code"),
            name=validated_data.get("name"),
            description=validated_data.get("description"),
            repository_url=validated_data.get("repository_url"),
            technical_contact=validated_data.get("technical_contact"),
            criticality=None if criticality is None else Criticality(criticality),
        )

    def to_representation(self, instance: Application) -> dict[str, Any]:
        return ApplicationSerializer(instance, context=self.context).data
