from django.db.models import QuerySet
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import mixins, status, viewsets
from rest_framework.filters import SearchFilter
from rest_framework.serializers import BaseSerializer

from teams.models import Team
from teams.serializers import (
    TeamCreateSerializer,
    TeamFilterSerializer,
    TeamSerializer,
    TeamUpdateSerializer,
)
from users.views import signed_in_user


@extend_schema_view(
    list=extend_schema(summary="Teams", parameters=[TeamFilterSerializer]),
    retrieve=extend_schema(summary="A team"),
    create=extend_schema(
        summary="Create a team",
        description="The creator becomes its first maintainer.",
        request=TeamCreateSerializer,
        responses={status.HTTP_201_CREATED: TeamSerializer},
    ),
    partial_update=extend_schema(
        summary="Change a team",
        description="Its maintainers and org admins may. The slug can't change.",
        request=TeamUpdateSerializer,
        responses=TeamSerializer,
    ),
)
class TeamViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet[Team],
):
    """Teams. Every signed-in user can see them all."""

    queryset = Team.objects.all()
    lookup_field = "slug"
    http_method_names = ["get", "post", "patch", "head", "options"]
    filter_backends = [SearchFilter]
    search_fields = ["slug", "name"]

    def get_queryset(self) -> QuerySet[Team]:
        teams = Team.objects.with_can_manage(signed_in_user(self.request))
        if self.action == "list":
            filters = TeamFilterSerializer(data=self.request.query_params)
            filters.is_valid(raise_exception=True)
            if filters.validated_data["without_active_maintainer"]:
                teams = teams.without_active_maintainer()
        return teams

    def get_serializer_class(self) -> type[BaseSerializer[Team]]:
        match self.action:
            case "create":
                return TeamCreateSerializer
            case "partial_update":
                return TeamUpdateSerializer
            case _:
                return TeamSerializer
