"""History for OAuth clients: which apps and agents may ask users for tokens.

``oauth2_provider.Application`` belongs to django-oauth-toolkit, so it is
tracked through a proxy here (see ``auth_history``). Tokens and grants aren't
tracked: they hold secrets and change constantly.
"""

from oauth2_provider.models import Application

from core.history import track_history


# client_secret is a (hashed) secret. updated changes on every save, and
# cimd_expires_at whenever a client's metadata document is fetched again.
@track_history(exclude=["client_secret", "updated", "cimd_expires_at"])
class OAuthClient(Application):  # type: ignore[misc]  # django-oauth-toolkit is untyped
    """A registered OAuth client: the web app, or an agent a user connected."""

    class Meta:
        proxy = True
        default_permissions = ()  # a history handle, not something to grant
