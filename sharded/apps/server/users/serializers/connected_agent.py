from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from users.models import OAuthClient


class ConnectedAgentSerializer(serializers.ModelSerializer[OAuthClient]):
    """An app or agent the signed-in user allowed to use the API as them."""

    scopes = serializers.SerializerMethodField()
    last_active_at = serializers.DateTimeField(
        read_only=True,
        allow_null=True,
        help_text="When it last signed in or got a fresh token; null if it hasn't since.",
    )

    class Meta:
        model = OAuthClient
        fields = ["id", "name", "client_id", "scopes", "last_active_at"]

    @extend_schema_field(serializers.ListField(child=serializers.CharField()))
    def get_scopes(self, client: OAuthClient) -> list[str]:
        """What it may do, from its newest token (``OAuthClient.objects.connected_to``)."""
        return sorted((client.last_scope or "").split())
