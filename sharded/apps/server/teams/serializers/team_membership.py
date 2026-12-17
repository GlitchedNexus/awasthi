from typing import Any

from rest_framework import serializers

from teams.models import TeamMembership, TeamRole
from teams.services import add_member, change_member_role
from users.models import User
from users.serializers import UserSerializer


class TeamMembershipSerializer(serializers.ModelSerializer[TeamMembership]):
    user = UserSerializer(read_only=True)

    class Meta:
        model = TeamMembership
        fields = ["id", "user", "role", "created_at"]


class TeamMembershipCreateSerializer(serializers.ModelSerializer[TeamMembership]):
    """Adds someone to the team in the view's context (``context["team"]``)."""

    user = serializers.SlugRelatedField[User](
        slug_field="username",
        queryset=User.objects.filter(is_active=True),
        help_text="Username of an active user.",
    )

    class Meta:
        model = TeamMembership
        fields = ["user", "role"]

    def create(self, validated_data: dict[str, Any]) -> TeamMembership:
        return add_member(
            team=self.context["team"],
            user=validated_data["user"],
            role=TeamRole(validated_data.get("role", TeamRole.MEMBER)),
            actor=self.context["request"].user,
        )

    def to_representation(self, instance: TeamMembership) -> dict[str, Any]:
        # pragma below: the output reads nothing from the context.
        return TeamMembershipSerializer(  # pragma: no mutate  # see above
            instance, context=self.context
        ).data


class TeamMembershipUpdateSerializer(serializers.ModelSerializer[TeamMembership]):
    class Meta:
        model = TeamMembership
        fields = ["role"]
        extra_kwargs = {"role": {"required": True}}

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        # PATCH is a partial update, which skips "required": the role is the whole change.
        if "role" not in attrs:
            raise serializers.ValidationError(
                {"role": [self.fields["role"].error_messages["required"]]}
            )
        return attrs

    def update(self, instance: TeamMembership, validated_data: dict[str, Any]) -> TeamMembership:
        return change_member_role(
            membership=instance,
            role=TeamRole(validated_data["role"]),
            actor=self.context["request"].user,
        )

    def to_representation(self, instance: TeamMembership) -> dict[str, Any]:
        # pragma below: the output reads nothing from the context.
        return TeamMembershipSerializer(  # pragma: no mutate  # see above
            instance, context=self.context
        ).data
