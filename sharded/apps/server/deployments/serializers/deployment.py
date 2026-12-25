from typing import Any

from rest_framework import serializers

from core.validators import validate_dns_label
from deployments.models import Deployment
from deployments.services import request_deployment


class DeploymentSerializer(serializers.ModelSerializer[Deployment]):
    environment = serializers.CharField(source="placement.environment.code")
    cluster = serializers.CharField(source="placement.cluster.code")
    namespace = serializers.CharField(source="placement.namespace")
    revision = serializers.IntegerField(source="revision.number")
    requested_by = serializers.CharField(source="requested_by.username")

    class Meta:
        model = Deployment
        fields = [
            "environment",
            "cluster",
            "namespace",
            "revision",
            "requested_by",
            "status",
            "rollout",
            "updated_at",
        ]


class DeploymentCreateSerializer(serializers.Serializer[Deployment]):
    environment = serializers.CharField(max_length=12, validators=[validate_dns_label])
    cluster = serializers.CharField(max_length=63, validators=[validate_dns_label])
    revision = serializers.IntegerField(min_value=1, max_value=2147483647)

    def create(self, validated_data: dict[str, Any]) -> Deployment:
        return request_deployment(
            application=self.context["application"],
            actor=self.context["request"].user,
            **validated_data,
        )

    def to_representation(self, instance: Deployment) -> dict[str, Any]:
        return DeploymentSerializer(instance).data
