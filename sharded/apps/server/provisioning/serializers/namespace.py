from rest_framework import serializers

from environments.models import Placement
from provisioning.models import NamespaceStatus


class NamespaceSerializer(serializers.ModelSerializer[Placement]):
    application = serializers.CharField(source="environment.application.code")
    environment = serializers.CharField(source="environment.code")
    cluster = serializers.CharField(source="cluster.code")
    status = serializers.ChoiceField(
        choices=NamespaceStatus.choices,
        read_only=True,
    )
    checked_at = serializers.DateTimeField(source="provisioning.updated_at", allow_null=True)

    class Meta:
        model = Placement
        fields = ["application", "environment", "cluster", "namespace", "status", "checked_at"]
