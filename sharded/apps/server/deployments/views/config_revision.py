from typing import Any

from django.db.models import QuerySet
from django.shortcuts import get_object_or_404
from django.utils.functional import cached_property
from drf_spectacular.utils import (
    OpenApiExample,
    OpenApiParameter,
    extend_schema,
    extend_schema_view,
)
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.serializers import BaseSerializer

from deployments.models import ConfigRevision
from deployments.serializers import ConfigRevisionCreateSerializer, ConfigRevisionSerializer
from environments.services import accessible_applications
from registry.models import Application
from users.views import signed_in_user


@extend_schema(parameters=[OpenApiParameter("application_code", str, OpenApiParameter.PATH)])
@extend_schema_view(
    create=extend_schema(
        request=ConfigRevisionCreateSerializer,
        responses={201: ConfigRevisionSerializer},
        examples=[
            OpenApiExample(
                "First revision",
                request_only=True,
                value={
                    "base_revision": 0,
                    "config": {
                        "apiVersion": "sharded.io/v1alpha1",
                        "kind": "ApplicationConfig",
                        "workloads": {
                            "api": {
                                "type": "web",
                                "image": "example/api:1.0",
                                "ports": [{"name": "http", "containerPort": 8000}],
                                "limits": {"cpu_millicores": 250, "memory_mib": 128},
                            }
                        },
                    },
                },
            )
        ],
    )
)
class ConfigRevisionViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    viewsets.GenericViewSet[ConfigRevision],
):
    """Application configuration history, newest first. Publishing does not deploy workloads."""

    queryset = ConfigRevision.objects.all()
    lookup_field = "number"
    lookup_value_regex = r"[1-9][0-9]{0,9}"

    @cached_property
    def application(self) -> Application:
        return get_object_or_404(
            accessible_applications(actor=signed_in_user(self.request)),
            code=self.kwargs["application_code"],
        )

    def get_queryset(self) -> QuerySet[ConfigRevision]:
        return ConfigRevision.objects.filter(application=self.application).select_related(
            "application", "created_by"
        )

    def get_serializer_context(self) -> dict[str, Any]:
        return {**super().get_serializer_context(), "application": self.application}

    def get_serializer_class(self) -> type[BaseSerializer[ConfigRevision]]:
        if self.action == "create":
            return ConfigRevisionCreateSerializer
        return ConfigRevisionSerializer

    @extend_schema(responses=ConfigRevisionSerializer)
    @action(detail=False, methods=["get"])
    def latest(self, request: Request, application_code: str) -> Response:
        revision = get_object_or_404(self.get_queryset()[:1])
        return Response(ConfigRevisionSerializer(revision).data)
