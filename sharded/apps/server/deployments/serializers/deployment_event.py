from django.db import models
from rest_framework import serializers


class DeploymentEventSerializer(serializers.Serializer[models.Model]):
    id = serializers.IntegerField(source="pgh_id")
    recorded_at = serializers.DateTimeField(source="pgh_created_at")
    environment = serializers.CharField(source="placement.environment.code")
    cluster = serializers.CharField(source="placement.cluster.code")
    namespace = serializers.CharField(source="placement.namespace")
    revision = serializers.IntegerField(source="revision.number")
    requested_by = serializers.CharField(source="requested_by.username")
    status = serializers.CharField()
    rollout = serializers.JSONField()
