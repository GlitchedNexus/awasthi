from django.db.models import QuerySet
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import mixins, viewsets

from users.models import OAuthClient
from users.serializers import ConnectedAgentSerializer
from users.services import disconnect_agent
from users.views.user import signed_in_user


@extend_schema_view(
    list=extend_schema(
        summary="My connected apps and agents",
        description="Those holding a token that still works for the signed-in user.",
    ),
    destroy=extend_schema(
        summary="Disconnect an app or agent",
        description=(
            "Revokes its tokens for the signed-in user: its next request is refused, "
            "and it must ask again to act for them."
        ),
    ),
)
class ConnectedAgentViewSet(
    mixins.ListModelMixin, mixins.DestroyModelMixin, viewsets.GenericViewSet[OAuthClient]
):
    """The signed-in user's connected apps and agents. Anyone else's are a 404."""

    queryset = OAuthClient.objects.none()
    serializer_class = ConnectedAgentSerializer

    def get_queryset(self) -> QuerySet[OAuthClient]:
        connected = OAuthClient.objects.connected_to(signed_in_user(self.request))
        # pragma below: pk only breaks ties between same-named clients, so pages
        # are stable; nothing observable depends on which comes first.
        return connected.order_by("name", "pk")  # pragma: no mutate  # see above

    def perform_destroy(self, instance: OAuthClient) -> None:
        disconnect_agent(user=signed_in_user(self.request), client=instance)
