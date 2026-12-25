from typing import Any

from django.db.models import QuerySet
from django.shortcuts import get_object_or_404
from django.utils.functional import cached_property
from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework import mixins, status, viewsets
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.serializers import BaseSerializer

from deployments.models import Deployment
from deployments.serializers import DeploymentCreateSerializer, DeploymentSerializer
from environments.services import accessible_applications
from registry.models import Application
from users.views import signed_in_user


@extend_schema(parameters=[OpenApiParameter("application_code", str, OpenApiParameter.PATH)])
@extend_schema_view(
    create=extend_schema(request=DeploymentCreateSerializer, responses={202: DeploymentSerializer})
)
class DeploymentViewSet(mixins.ListModelMixin, viewsets.GenericViewSet[Deployment]):
    """List desired revisions or queue one for a specific placement."""

    queryset = Deployment.objects.all()

    @cached_property
    def application(self) -> Application:
        return get_object_or_404(
            accessible_applications(actor=signed_in_user(self.request)),
            code=self.kwargs["application_code"],
        )

    def get_queryset(self) -> QuerySet[Deployment]:
        return Deployment.objects.filter(
            placement__environment__application=self.application
        ).select_related("placement__environment", "placement__cluster", "revision", "requested_by")

    def get_serializer_class(self) -> type[BaseSerializer[Deployment]]:
        if self.action == "create":
            return DeploymentCreateSerializer
        return DeploymentSerializer

    def get_serializer_context(self) -> dict[str, Any]:
        return {**super().get_serializer_context(), "application": self.application}

    def create(self, request: Request, application_code: str) -> Response:
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_202_ACCEPTED)
