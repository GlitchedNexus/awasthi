"""Models for the users app, one module per model.

Django only discovers models imported here, so every new model module must be
re-exported below (and listed in ``__all__``).
"""

from users.models.auth_history import AuthGroup, GroupPermission, UserGroup, UserPermission
from users.models.oauth_history import OAuthClient
from users.models.user import EmailRequiredUserManager, User

__all__ = [
    "AuthGroup",
    "EmailRequiredUserManager",
    "GroupPermission",
    "OAuthClient",
    "User",
    "UserGroup",
    "UserPermission",
]
