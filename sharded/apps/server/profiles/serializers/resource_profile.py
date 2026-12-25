from typing import Any

from rest_framework import serializers

from core.validators import validate_dns_label
from profiles.models import ResourceProfile
from profiles.services import create_profile, update_profile


class ResourceProfileSerializer(serializers.ModelSerializer[ResourceProfile]):
    class Meta:
        model = ResourceProfile
        fields = ["code", "max_pods", "cpu_millicores", "memory_mib", "created_at", "updated_at"]


class ProfileInputSerializer(serializers.ModelSerializer[ResourceProfile]):
    def to_representation(self, instance: ResourceProfile) -> dict[str, Any]:
        return ResourceProfileSerializer(instance).data


class ProfileCreateSerializer(ProfileInputSerializer):
    class Meta:
        model = ResourceProfile
        fields = ["code", "max_pods", "cpu_millicores", "memory_mib"]
        extra_kwargs = {"code": {"validators": [validate_dns_label]}}

    def create(self, validated_data: dict[str, Any]) -> ResourceProfile:
        return create_profile(actor=self.context["request"].user, **validated_data)


class ProfileUpdateSerializer(ProfileInputSerializer):
    class Meta:
        model = ResourceProfile
        fields = ["max_pods", "cpu_millicores", "memory_mib"]

    def update(self, instance: ResourceProfile, validated_data: dict[str, Any]) -> ResourceProfile:
        return update_profile(
            actor=self.context["request"].user, profile=instance, **validated_data
        )
