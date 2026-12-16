"""Views for the users app, one module per resource; re-export each view here."""

from users.views.user import UserViewSet

__all__ = ["UserViewSet"]
