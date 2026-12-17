from typing import Any

from django.db.models import QuerySet
from django.shortcuts import get_object_or_404
from django.utils.functional import cached_property
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework import mixins, status, viewsets
from rest_framework.serializers import BaseSerializer

from teams.models import Team, TeamMembership
from teams.serializers import (
    TeamMembershipCreateSerializer,
    TeamMembershipSerializer,
    TeamMembershipUpdateSerializer,
)
from teams.services import remove_member
from users.views import signed_in_user


@extend_schema(parameters=[OpenApiParameter("team_slug", OpenApiTypes.STR, OpenApiParameter.PATH)])
@extend_schema_view(
    list=extend_schema(summary="A team's members"),
    create=extend_schema(
        summary="Add a member",
        description="The team's maintainers and org admins may.",
        request=TeamMembershipCreateSerializer,
        responses={status.HTTP_201_CREATED: TeamMembershipSerializer},
    ),
    partial_update=extend_schema(
        summary="Change a member's role",
        description="A team always keeps at least one active maintainer.",
        request=TeamMembershipUpdateSerializer,
        responses=TeamMembershipSerializer,
    ),
    destroy=extend_schema(
        summary="Remove a member",
        description=(
            "Maintainers and org admins may remove anyone; members may leave. "
            "A team always keeps at least one active maintainer."
        ),
    ),
)
class TeamMembershipViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet[TeamMembership],
):
    """A team's members, under ``/teams/<slug>/members/``. Every signed-in user can see them."""

    queryset = TeamMembership.objects.all()
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    @cached_property
    def team(self) -> Team:
        return get_object_or_404(Team, slug=self.kwargs["team_slug"])

    def get_queryset(self) -> QuerySet[TeamMembership]:
        return TeamMembership.objects.filter(team=self.team).select_related("user")

    def get_serializer_context(self) -> dict[str, Any]:
        return {**super().get_serializer_context(), "team": self.team}

    def get_serializer_class(self) -> type[BaseSerializer[TeamMembership]]:
        match self.action:
            case "create":
                return TeamMembershipCreateSerializer
            case "partial_update":
                return TeamMembershipUpdateSerializer
            case _:
                return TeamMembershipSerializer

    def perform_destroy(self, instance: TeamMembership) -> None:
        remove_member(membership=instance, actor=signed_in_user(self.request))
