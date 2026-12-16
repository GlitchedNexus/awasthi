"""Serializers for the users app, one module per resource."""

from users.serializers.user import CurrentUserSerializer, UserSerializer

__all__ = ["CurrentUserSerializer", "UserSerializer"]
