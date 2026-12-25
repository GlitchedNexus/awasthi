from typing import Any

from rest_framework import serializers

from core.validators import DNS_LABEL_MAX_LENGTH, validate_dns_label
from environments.models import Placement
from environments.services import assign_profile, create_placement
from profiles.models import DEFAULT_PROFILE


class PlacementSerializer(serializers.ModelSerializer[Placement]):
    cluster = serializers.CharField(source="cluster.code")

    profile = serializers.CharField(source="profile_id")

    class Meta:
        model = Placement
        fields = ["cluster", "namespace", "profile", "created_at"]


class PlacementCreateSerializer(serializers.Serializer[Placement]):
    cluster = serializers.CharField(
        max_length=DNS_LABEL_MAX_LENGTH, validators=[validate_dns_label]
    )

    profile = serializers.CharField(
        max_length=DNS_LABEL_MAX_LENGTH, validators=[validate_dns_label], default=DEFAULT_PROFILE
    )

    def create(self, validated_data: dict[str, Any]) -> Placement:
        return create_placement(
            environment=self.context["environment"],
            actor=self.context["request"].user,
            cluster_code=validated_data["cluster"],
            profile_code=validated_data["profile"],
        )

    def to_representation(self, instance: Placement) -> dict[str, Any]:
        return PlacementSerializer(instance).data


class PlacementUpdateSerializer(serializers.Serializer[Placement]):
    profile = serializers.CharField(
        max_length=DNS_LABEL_MAX_LENGTH, validators=[validate_dns_label]
    )

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        if "profile" not in attrs:
            raise serializers.ValidationError({"profile": ["This field is required."]})
        return attrs

    def update(self, instance: Placement, validated_data: dict[str, Any]) -> Placement:
        return assign_profile(
            placement=instance,
            actor=self.context["request"].user,
            profile_code=validated_data["profile"],
        )

    def to_representation(self, instance: Placement) -> dict[str, Any]:
        return PlacementSerializer(instance).data
