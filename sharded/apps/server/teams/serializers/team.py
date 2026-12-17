from typing import Any

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from core.validators import validate_dns_label
from teams.models import Team
from teams.services import create_team, update_team


class TeamCanSerializer(serializers.Serializer[dict[str, bool]]):
    """What the signed-in user may do with a team. The server still checks every request."""

    manage = serializers.BooleanField(
        help_text="Change the team and its members (its maintainers, and org admins)."
    )


class TeamSerializer(serializers.ModelSerializer[Team]):
    can = serializers.SerializerMethodField()

    class Meta:
        model = Team
        fields = ["slug", "name", "description", "created_at", "updated_at", "can"]

    @extend_schema_field(TeamCanSerializer)
    def get_can(self, team: Team) -> dict[str, bool]:
        # Lists annotate it in one query (Team.objects.with_can_manage); a team
        # just created or changed is a single object, so asking it is cheap.
        can_manage: bool | None = getattr(team, "can_manage", None)
        if can_manage is None:
            can_manage = team.can_be_managed_by(self.context["request"].user)
        return {"manage": can_manage}


class TeamFilterSerializer(serializers.Serializer[dict[str, Any]]):
    """Query parameters for listing teams."""

    without_active_maintainer = serializers.BooleanField(
        required=False,
        help_text=(
            "Only teams that no active user can manage: an org admin should appoint a maintainer."
        ),
    )


class TeamCreateSerializer(serializers.ModelSerializer[Team]):
    class Meta:
        model = Team
        fields = ["slug", "name", "description"]
        # Without DRF's own uniqueness check, a taken slug is the service's
        # 409 conflict rather than a 400.
        extra_kwargs = {"slug": {"validators": [validate_dns_label]}}

    def create(self, validated_data: dict[str, Any]) -> Team:
        return create_team(
            slug=validated_data["slug"],
            name=validated_data["name"],
            description=validated_data.get("description", ""),
            created_by=self.context["request"].user,
        )

    def to_representation(self, instance: Team) -> dict[str, Any]:
        return TeamSerializer(instance, context=self.context).data


class TeamUpdateSerializer(serializers.ModelSerializer[Team]):
    """The slug isn't here: it never changes (it may be a label value elsewhere)."""

    class Meta:
        model = Team
        fields = ["name", "description"]

    def update(self, instance: Team, validated_data: dict[str, Any]) -> Team:
        return update_team(
            team=instance,
            actor=self.context["request"].user,
            name=validated_data.get("name"),
            description=validated_data.get("description"),
        )

    def to_representation(self, instance: Team) -> dict[str, Any]:
        # pragma below: the view's team is annotated with can_manage, so the
        # output needn't ask the request who is signed in.
        return TeamSerializer(  # pragma: no mutate  # see above
            instance, context=self.context
        ).data
