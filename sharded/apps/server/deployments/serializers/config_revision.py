from typing import Any

from rest_framework import serializers

from deployments.models import ConfigRevision
from deployments.services import create_revision


class ConfigRevisionSerializer(serializers.ModelSerializer[ConfigRevision]):
    application = serializers.CharField(source="application.code")
    created_by = serializers.CharField(source="created_by.username")

    class Meta:
        model = ConfigRevision
        fields = ["application", "number", "config", "created_by", "created_at"]


class ConfigRevisionCreateSerializer(serializers.Serializer[ConfigRevision]):
    config = serializers.JSONField(
        help_text="Complete sharded.io/v1alpha1 ApplicationConfig. Supply secret references only."
    )
    base_revision = serializers.IntegerField(
        required=False,
        min_value=0,
        help_text="Require this latest revision number. Use 0 for the initial revision.",
    )

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        # A misspelled base_revision must not silently disable the stale-write check.
        unexpected = self.initial_data.keys() - self.fields.keys()
        if unexpected:
            raise serializers.ValidationError({key: ["Unknown field."] for key in unexpected})
        return attrs

    def create(self, validated_data: dict[str, Any]) -> ConfigRevision:
        return create_revision(
            application=self.context["application"],
            actor=self.context["request"].user,
            **validated_data,
        )

    def to_representation(self, instance: ConfigRevision) -> dict[str, Any]:
        return ConfigRevisionSerializer(instance).data
