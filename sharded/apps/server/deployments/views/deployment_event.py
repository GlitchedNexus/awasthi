from django.apps import apps
from django.db import models
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import mixins, viewsets

from deployments.serializers import DeploymentEventSerializer
from environments.services import accessible_applications
from users.views import signed_in_user


@extend_schema(parameters=[OpenApiParameter("application_code", str, OpenApiParameter.PATH)])
class DeploymentEventViewSet(mixins.ListModelMixin, viewsets.GenericViewSet[models.Model]):
    """List changes to deployment requests and health, newest first."""

    queryset: models.QuerySet[models.Model] = apps.get_model(
        "deployments", "DeploymentEvent"
    ).objects.all()
    serializer_class = DeploymentEventSerializer

    def get_queryset(self) -> models.QuerySet[models.Model]:
        application = get_object_or_404(
            accessible_applications(actor=signed_in_user(self.request)),
            code=self.kwargs["application_code"],
        )
        return (
            self.queryset.filter(placement__environment__application=application)
            .select_related(
                "placement__environment", "placement__cluster", "revision", "requested_by"
            )
            .order_by("-pgh_id")
        )
