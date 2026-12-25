from typing import Any

from django.db.models import QuerySet
from django.shortcuts import get_object_or_404
from django.utils.functional import cached_property
from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework import mixins, viewsets
from rest_framework.serializers import BaseSerializer

from environments.models import Environment
from environments.serializers import EnvironmentCreateSerializer, EnvironmentSerializer
from environments.services import accessible_applications
from registry.models import Application
from users.views import signed_in_user


@extend_schema(parameters=[OpenApiParameter("application_code", str, OpenApiParameter.PATH)])
@extend_schema_view(
    create=extend_schema(
        request=EnvironmentCreateSerializer, responses={201: EnvironmentSerializer}
    )
)
class EnvironmentViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    viewsets.GenericViewSet[Environment],
):
    queryset = Environment.objects.all()
    lookup_field = "code"

    @cached_property
    def application(self) -> Application:
        return get_object_or_404(
            accessible_applications(actor=signed_in_user(self.request)),
            code=self.kwargs["application_code"],
        )

    def get_queryset(self) -> QuerySet[Environment]:
        return Environment.objects.filter(application=self.application).select_related(
            "application"
        )

    def get_serializer_context(self) -> dict[str, Any]:
        return {**super().get_serializer_context(), "application": self.application}

    def get_serializer_class(self) -> type[BaseSerializer[Environment]]:
        if self.action == "create":
            return EnvironmentCreateSerializer
        return EnvironmentSerializer
