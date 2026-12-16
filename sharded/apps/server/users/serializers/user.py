from django.contrib.auth.models import Group
from oauth2_provider.models import AccessToken
from rest_framework import serializers

from users.models import User


class UserSerializer(serializers.ModelSerializer[User]):
    """A user as others see them: enough to recognise and pick them, no contact details."""

    class Meta:
        model = User
        fields = ["id", "username", "first_name", "last_name", "is_active"]


class CurrentUserSerializer(serializers.ModelSerializer[User]):
    """The signed-in user, their roles, and what the request's token allows.

    Clients use the roles and scopes to decide what to offer; the server still
    checks every request.
    """

    groups = serializers.SlugRelatedField[Group](many=True, read_only=True, slug_field="name")
    is_reviewer = serializers.BooleanField(read_only=True)
    is_org_admin = serializers.BooleanField(read_only=True)
    scopes = serializers.SerializerMethodField(
        help_text="The token's scopes; null when the request has no token (a session)."
    )

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "groups",
            "is_reviewer",
            "is_org_admin",
            "scopes",
        ]

    def get_scopes(self, user: User) -> list[str] | None:
        token = self.context["request"].auth
        if not isinstance(token, AccessToken):
            return None
        return sorted(token.scope.split())
