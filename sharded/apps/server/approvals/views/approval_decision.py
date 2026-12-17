from django.db.models import QuerySet
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import mixins, status, viewsets
from rest_framework.serializers import BaseSerializer

from approvals.models import ApprovalDecision
from approvals.serializers import (
    ApprovalDecisionCreateSerializer,
    ApprovalDecisionFilterSerializer,
    ApprovalDecisionSerializer,
)
from core.permissions import REVIEW_SCOPE
from users.views import signed_in_user


@extend_schema_view(
    list=extend_schema(summary="Review decisions", parameters=[ApprovalDecisionFilterSerializer]),
    retrieve=extend_schema(summary="A review decision"),
    create=extend_schema(
        summary="Decide on an application",
        description=(
            "Reviewers only, and not on their own teams' applications. Moves the "
            "application to its new status. Needs the registry:review scope."
        ),
        request=ApprovalDecisionCreateSerializer,
        responses={status.HTTP_201_CREATED: ApprovalDecisionSerializer},
    ),
)
class ApprovalDecisionViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    viewsets.GenericViewSet[ApprovalDecision],
):
    """Reviewers' decisions: each application's review history, oldest first.

    The owning team, reviewers and org admins see them; to anyone else they
    don't exist. Decisions can't be changed or deleted.
    """

    queryset = ApprovalDecision.objects.all()
    write_scope = REVIEW_SCOPE

    def get_queryset(self) -> QuerySet[ApprovalDecision]:
        decisions = ApprovalDecision.objects.visible_to(
            signed_in_user(self.request)
        ).select_related("application", "decided_by")
        if self.action != "list":
            return decisions
        filters = ApprovalDecisionFilterSerializer(data=self.request.query_params)
        filters.is_valid(raise_exception=True)
        wanted = filters.validated_data
        if "application" in wanted:
            decisions = decisions.filter(application__code=wanted["application"])
        if "outcome" in wanted:
            decisions = decisions.filter(outcome=wanted["outcome"])
        return decisions

    def get_serializer_class(self) -> type[BaseSerializer[ApprovalDecision]]:
        match self.action:
            case "create":
                return ApprovalDecisionCreateSerializer
            case _:
                return ApprovalDecisionSerializer
