from django.db.models import QuerySet
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.filters import SearchFilter
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.serializers import BaseSerializer

from registry.models import Application
from registry.serializers import (
    ApplicationCreateSerializer,
    ApplicationFilterSerializer,
    ApplicationSerializer,
    ApplicationUpdateSerializer,
)
from registry.services import (
    decommission_application,
    delete_application,
    submit_application,
    withdraw_application,
)
from users.views import signed_in_user


@extend_schema_view(
    list=extend_schema(summary="Applications", parameters=[ApplicationFilterSerializer]),
    retrieve=extend_schema(summary="An application"),
    create=extend_schema(
        summary="Register an application",
        description="A draft, owned by a team the signed-in user manages.",
        request=ApplicationCreateSerializer,
        responses={status.HTTP_201_CREATED: ApplicationSerializer},
    ),
    partial_update=extend_schema(
        summary="Change an application",
        description="Which fields may change depends on its status (editable_fields).",
        request=ApplicationUpdateSerializer,
        responses=ApplicationSerializer,
    ),
    destroy=extend_schema(
        summary="Delete a draft",
        description="Only drafts that were never reviewed. Anything else keeps its code.",
    ),
    submit=extend_schema(summary="Send for review", request=None, responses=ApplicationSerializer),
    withdraw=extend_schema(
        summary="Take back from review, to draft", request=None, responses=ApplicationSerializer
    ),
    decommission=extend_schema(
        summary="Retire an approved application", request=None, responses=ApplicationSerializer
    ),
)
class ApplicationViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet[Application],
):
    """Applications.

    Everyone signed in sees the catalog (approved, suspended, decommissioned);
    drafts, reviews and rejections only the owning team, reviewers and org
    admins see. Anything else is a 404. Managers of the owning team change them.
    """

    queryset = Application.objects.all()
    lookup_field = "code"
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    filter_backends = [SearchFilter]
    search_fields = ["code", "name"]

    def get_queryset(self) -> QuerySet[Application]:
        user = signed_in_user(self.request)
        applications = (
            Application.objects.visible_to(user)
            .with_can_manage(user)
            .select_related("owner_team", "technical_contact")
        )
        if self.action != "list":
            return applications
        filters = ApplicationFilterSerializer(data=self.request.query_params)
        filters.is_valid(raise_exception=True)
        wanted = filters.validated_data
        if "status" in wanted:
            applications = applications.filter(status=wanted["status"])
        if "owner_team" in wanted:
            applications = applications.filter(owner_team__slug=wanted["owner_team"])
        if "criticality" in wanted:
            applications = applications.filter(criticality=wanted["criticality"])
        if wanted["needs_contact"]:
            applications = applications.needing_contact()
        return applications

    def get_serializer_class(self) -> type[BaseSerializer[Application]]:
        match self.action:
            case "create":
                return ApplicationCreateSerializer
            case "partial_update":
                return ApplicationUpdateSerializer
            case _:
                return ApplicationSerializer

    def perform_destroy(self, instance: Application) -> None:
        delete_application(application=instance, actor=signed_in_user(self.request))

    @action(detail=True, methods=["post"])
    def submit(self, request: Request, code: str) -> Response:
        return self._respond(
            submit_application(application=self.get_object(), actor=signed_in_user(request))
        )

    @action(detail=True, methods=["post"])
    def withdraw(self, request: Request, code: str) -> Response:
        return self._respond(
            withdraw_application(application=self.get_object(), actor=signed_in_user(request))
        )

    @action(detail=True, methods=["post"])
    def decommission(self, request: Request, code: str) -> Response:
        return self._respond(
            decommission_application(application=self.get_object(), actor=signed_in_user(request))
        )

    def _respond(self, application: Application) -> Response:
        return Response(self.get_serializer(application).data)
