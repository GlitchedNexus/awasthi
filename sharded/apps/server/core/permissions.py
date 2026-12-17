"""Permission classes shared by every API view.

A token's scopes limit what a client may do on its user's behalf; the user's
own permissions still apply on top (services decide those). Both defaults in
``REST_FRAMEWORK["DEFAULT_PERMISSION_CLASSES"]`` apply to every API view.
"""

from typing import TYPE_CHECKING

from oauth2_provider.models import AccessToken
from oauth2_provider.www_authenticate import build_bearer_challenge
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import SAFE_METHODS, BasePermission
from rest_framework.request import Request

from core.authentication import OAuth2Authentication, resource_metadata_url

if TYPE_CHECKING:
    # Not at runtime: rest_framework.views imports the default permission classes.
    from rest_framework.views import APIView

# The scopes a token can have; OAUTH2_PROVIDER["SCOPES"] describes them.
READ_SCOPE = "registry:read"
WRITE_SCOPE = "registry:write"
REVIEW_SCOPE = "registry:review"


class InsufficientScope(PermissionDenied):
    """``403``: the token lacks a scope the request needs (RFC 6750 §3.1).

    Carries the ``WWW-Authenticate`` challenge naming the scope, which DRF's
    exception handler puts on the response, so the client can ask for it.
    """

    def __init__(self, *, scope: str, request: Request) -> None:
        super().__init__(f"This token doesn't have the {scope} scope.")
        self.auth_header: str = build_bearer_challenge(
            # Only used to derive the metadata URL, which is passed below.
            request,  # pragma: no mutate  # see above
            oauth2_error={"error": "insufficient_scope", "scope": scope},
            realm=OAuth2Authentication.www_authenticate_realm,
            resource_metadata_url=resource_metadata_url(request),
        )


class HasTokenScope(BasePermission):
    """The token has the scope the request needs.

    Reads need ``registry:read``. Writes need the view's ``write_scope``:
    ``registry:write`` unless the view sets another (``registry:review`` for
    recording decisions).

    Requests authenticated without a token aren't limited by scopes: the
    browsable API's session in development, and ``force_authenticate`` in tests.
    Production authenticates the API with tokens only.
    """

    def has_permission(self, request: Request, view: APIView) -> bool:
        if not isinstance(request.auth, AccessToken):
            return True
        scope = required_scope(str(request.method), view)
        if not request.auth.allow_scopes([scope]):
            raise InsufficientScope(scope=scope, request=request)
        return True


def required_scope(method: str, view: APIView) -> str:
    """The scope a ``method`` request to ``view`` needs."""
    if method in SAFE_METHODS:
        return READ_SCOPE
    write_scope: str = getattr(view, "write_scope", WRITE_SCOPE)
    return write_scope
