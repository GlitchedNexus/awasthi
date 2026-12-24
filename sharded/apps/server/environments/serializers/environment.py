from typing import Any

from rest_framework import serializers

from environments.models import Environment
from environments.services import create_environment


class EnvironmentSerializer(serializers.ModelSerializer[Environment]):
    application = serializers.CharField(source="application.code")

    class Meta:
        model = Environment
        fields = ["application", "code", "created_at"]


class EnvironmentCreateSerializer(serializers.ModelSerializer[Environment]):
    class Meta:
        model = Environment
        fields = ["code"]

    def create(self, validated_data: dict[str, Any]) -> Environment:
        return create_environment(
            application=self.context["application"],
            actor=self.context["request"].user,
            code=validated_data["code"],
        )

    def to_representation(self, instance: Environment) -> dict[str, Any]:
        return EnvironmentSerializer(instance).data
