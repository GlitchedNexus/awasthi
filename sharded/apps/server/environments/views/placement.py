from typing import Any

from django.db.models import QuerySet
from django.shortcuts import get_object_or_404
from django.utils.functional import cached_property
from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework import mixins, viewsets
from rest_framework.serializers import BaseSerializer

from environments.models import Environment, Placement
from environments.serializers import PlacementCreateSerializer, PlacementSerializer
from environments.services import accessible_applications
from users.views import signed_in_user


@extend_schema(
    parameters=[
        OpenApiParameter("application_code", str, OpenApiParameter.PATH),
        OpenApiParameter("environment_code", str, OpenApiParameter.PATH),
    ]
)
@extend_schema_view(
    create=extend_schema(request=PlacementCreateSerializer, responses={201: PlacementSerializer})
)
class PlacementViewSet(
    mixins.ListModelMixin, mixins.CreateModelMixin, viewsets.GenericViewSet[Placement]
):
    queryset = Placement.objects.all()

    @cached_property
    def environment(self) -> Environment:
        return get_object_or_404(
            Environment.objects.select_related("application"),
            application__in=accessible_applications(actor=signed_in_user(self.request)),
            application__code=self.kwargs["application_code"],
            code=self.kwargs["environment_code"],
        )

    def get_queryset(self) -> QuerySet[Placement]:
        return Placement.objects.filter(environment=self.environment).select_related("cluster")

    def get_serializer_context(self) -> dict[str, Any]:
        return {**super().get_serializer_context(), "environment": self.environment}

    def get_serializer_class(self) -> type[BaseSerializer[Placement]]:
        if self.action == "create":
            return PlacementCreateSerializer
        return PlacementSerializer
