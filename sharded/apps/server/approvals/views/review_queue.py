from django.db.models import QuerySet
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import mixins, viewsets

from approvals.serializers import ReviewQueueEntrySerializer
from approvals.services import review_queue
from registry.models import Application
from users.views import signed_in_user


@extend_schema_view(
    list=extend_schema(
        summary="My review queue",
        description=(
            "Submitted applications waiting for a decision, longest waiting first, "
            "leaving out the reviewer's own teams'. Reviewers only."
        ),
    ),
)
class ReviewQueueViewSet(mixins.ListModelMixin, viewsets.GenericViewSet[Application]):
    """The signed-in reviewer's queue."""

    queryset = Application.objects.none()
    serializer_class = ReviewQueueEntrySerializer

    def get_queryset(self) -> QuerySet[Application]:
        user = signed_in_user(self.request)
        return (
            review_queue(reviewer=user)
            .with_can_manage(user)
            .select_related("owner_team", "technical_contact")
        )
