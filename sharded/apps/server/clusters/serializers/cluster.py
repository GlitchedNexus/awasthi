from typing import Any

from rest_framework import serializers

from clusters.models import Cluster
from clusters.services import register_cluster, update_cluster
from core.validators import validate_dns_label


class ClusterSerializer(serializers.ModelSerializer[Cluster]):
    class Meta:
        model = Cluster
        fields = [
            "code",
            "name",
            "provider",
            "region",
            "enabled",
            "health",
            "checked_at",
            "created_at",
            "updated_at",
        ]


class ClusterInputSerializer(serializers.ModelSerializer[Cluster]):
    def to_representation(self, instance: Cluster) -> dict[str, Any]:
        return ClusterSerializer(instance).data


class ClusterCreateSerializer(ClusterInputSerializer):
    enabled = serializers.BooleanField(default=True)

    class Meta:
        model = Cluster
        fields = ["code", "name", "provider", "region", "enabled"]
        extra_kwargs = {"code": {"validators": [validate_dns_label]}}

    def create(self, validated_data: dict[str, Any]) -> Cluster:
        return register_cluster(actor=self.context["request"].user, **validated_data)


class ClusterUpdateSerializer(ClusterInputSerializer):
    class Meta:
        model = Cluster
        fields = ["name", "region", "enabled"]

    def update(self, instance: Cluster, validated_data: dict[str, Any]) -> Cluster:
        return update_cluster(
            actor=self.context["request"].user, cluster=instance, **validated_data
        )
