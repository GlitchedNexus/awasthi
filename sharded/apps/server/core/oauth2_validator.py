"""Where the authorization server may send a sign-in code: https, or the user's own machine.

Command-line agents (MCP clients running on the user's machine) can't receive
a code at an https address: they listen on a loopback port for the moment of
sign-in (RFC 8252 section 7.3). So plain http is allowed as a redirect URI scheme,
and this validator limits it to loopback hosts (127.0.0.1, ::1, localhost),
where the code never leaves the user's machine. Every other redirect must be
https. Registration (the admin, CIMD documents) accepts any http URI; this is
where it's refused.
"""

from typing import Any
from urllib.parse import urlsplit

from oauth2_provider.oauth2_validators import OAuth2Validator as BaseOAuth2Validator

# The loopback IP literals, and "localhost": RFC 8252 section 8.3 permits it
# but doesn't recommend it (a name can resolve somewhere else on a
# misconfigured machine). Many native clients sign in through
# http://localhost:<port>/callback, and most can't be told to use 127.0.0.1.
LOOPBACK_HOSTS = frozenset({"127.0.0.1", "::1", "localhost"})


def is_allowed_redirect(uri: str) -> bool:
    """Whether a code may be sent to ``uri``: https, or http back to a loopback host."""
    parts = urlsplit(uri)
    return parts.scheme == "https" or (parts.scheme == "http" and parts.hostname in LOOPBACK_HOSTS)


class OAuth2Validator(BaseOAuth2Validator):  # type: ignore[misc]  # django-oauth-toolkit is untyped
    """django-oauth-toolkit's validator, refusing http redirects except to loopback hosts."""

    def validate_redirect_uri(
        self, client_id: str, redirect_uri: str, request: Any, *args: Any, **kwargs: Any
    ) -> bool:
        # pragma below: the base checks redirect_uri against request.client and
        # ignores the other arguments, so changing them makes no difference.
        allowed = super().validate_redirect_uri(
            client_id, redirect_uri, request, *args, **kwargs
        )  # pragma: no mutate  # see above
        return is_allowed_redirect(redirect_uri) and bool(allowed)
