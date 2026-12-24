from typing import Any

from rest_framework import serializers

from core.validators import DNS_LABEL_MAX_LENGTH, validate_dns_label
from environments.models import Placement
from environments.services import create_placement


class PlacementSerializer(serializers.ModelSerializer[Placement]):
    cluster = serializers.CharField(source="cluster.code")

    class Meta:
        model = Placement
        fields = ["cluster", "namespace", "created_at"]


class PlacementCreateSerializer(serializers.Serializer[Placement]):
    cluster = serializers.CharField(
        max_length=DNS_LABEL_MAX_LENGTH, validators=[validate_dns_label]
    )

    def create(self, validated_data: dict[str, Any]) -> Placement:
        return create_placement(
            environment=self.context["environment"],
            actor=self.context["request"].user,
            cluster_code=validated_data["cluster"],
        )

    def to_representation(self, instance: Placement) -> dict[str, Any]:
        return PlacementSerializer(instance).data
