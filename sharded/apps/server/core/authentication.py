"""How API requests are authenticated: OAuth 2.1 bearer tokens.

This server is its own authorization server (django-oauth-toolkit, ``/o/``).
The REST API is one protected resource, identified as ``<origin>/api``; its
RFC 9728 metadata is at ``/.well-known/oauth-protected-resource/api``, and a
token restricted to another resource (RFC 8707) isn't accepted here.
"""

from typing import Any

import pghistory
from django.contrib.auth.base_user import AbstractBaseUser
from django.http import HttpRequest
from django.urls import reverse
from oauth2_provider.contrib.rest_framework import OAuth2ProtectedResourceAuthentication

# The REST API's path under the origin: its resource identifier is <origin>/api.
API_RESOURCE_PATH = "api"


def resource_metadata_url(request: HttpRequest, resource_path: str = API_RESOURCE_PATH) -> str:
    """Absolute URL of a protected resource's metadata (RFC 9728): the REST API's by default."""
    return request.build_absolute_uri(
        reverse(
            "oauth2_provider:oauth-resource-metadata-path",
            kwargs={"resource_path": resource_path},
        )
    )


class OAuth2Authentication(OAuth2ProtectedResourceAuthentication):  # type: ignore[misc]  # untyped
    """Bearer tokens issued by this server.

    A missing or invalid token gets ``401`` with a ``WWW-Authenticate: Bearer``
    challenge that points at the API's resource metadata, so clients can
    discover where to get a token.

    A deactivated user's tokens stop working at once (README "Users"):
    django-oauth-toolkit doesn't check ``is_active`` itself.

    Also tells the change history who made the change and through which client:
    ``HistoryMiddleware`` runs before DRF authenticates, so it can't know.
    """

    def authenticate(self, request: HttpRequest) -> tuple[AbstractBaseUser, Any] | None:
        result: tuple[AbstractBaseUser, Any] | None = super().authenticate(request)
        if result is None:
            return None
        user, token = result
        if not user.is_active:
            # The same answer as for a token we don't know: nothing to learn from it.
            request.oauth2_error = {  # type: ignore[attr-defined]  # read by authenticate_header
                "error": "invalid_token",
                "error_description": "The access token is invalid.",
            }
            return None
        # Adds to the context HistoryMiddleware opened for writes; ignored otherwise.
        pghistory.context(user=user.pk, **_client_context(token.application))
        return result

    def get_resource_metadata_url(self, request: HttpRequest) -> str:
        return resource_metadata_url(request)


def _client_context(application: Any) -> dict[str, str]:
    """The client a token was issued to, for the history; none for a token without one."""
    if application is None:
        return {}
    return {"client": application.name, "client_id": application.client_id}
