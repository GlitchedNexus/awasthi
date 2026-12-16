"""History for OAuth clients: which apps and agents may ask users for tokens.

``oauth2_provider.Application`` belongs to django-oauth-toolkit, so it is
tracked through a proxy here (see ``auth_history``). Tokens and grants aren't
tracked: they hold secrets and change constantly. The proxy also says which
clients a user connected (``OAuthClient.objects.connected_to``).
"""

from typing import Any, ClassVar

from django.db import models
from django.db.models import Exists, OuterRef, Q, Subquery
from django.utils import timezone
from oauth2_provider.models import AccessToken, Application, RefreshToken

from core.history import track_history
from users.models.user import User


class OAuthClientQuerySet(models.QuerySet[Any]):  # Application is untyped
    def connected_to(self, user: User) -> OAuthClientQuerySet:
        """The clients ``user`` connected: they hold a token that still works for them.

        An unexpired access token, or a refresh token that wasn't revoked (it
        gets new access tokens without asking the user). Annotates
        ``last_scope`` and ``last_active_at`` from the newest access token:
        what the client may do, and when it last signed in or refreshed.
        """
        tokens = AccessToken.objects.filter(application=OuterRef("pk"), user=user)
        live_access = tokens.filter(expires__gt=timezone.now())
        live_refresh = RefreshToken.objects.filter(
            application=OuterRef("pk"), user=user, revoked__isnull=True
        )
        newest = tokens.order_by("-created")
        connected: OAuthClientQuerySet = self.filter(  # the stubs lose the type: Any model
            Q(Exists(live_access)) | Q(Exists(live_refresh))
        ).annotate(
            last_scope=Subquery(newest.values("scope")[:1]),
            last_active_at=Subquery(newest.values("created")[:1]),
        )
        return connected


OAuthClientManager = models.Manager.from_queryset(OAuthClientQuerySet)


# client_secret is a (hashed) secret. updated changes on every save, and
# cimd_expires_at whenever a client's metadata document is fetched again.
@track_history(exclude=["client_secret", "updated", "cimd_expires_at"])
class OAuthClient(Application):  # type: ignore[misc]  # django-oauth-toolkit is untyped
    """A registered OAuth client: the web app, or an agent a user connected."""

    objects: ClassVar[OAuthClientManager[Any]] = OAuthClientManager()

    class Meta:
        proxy = True
        default_permissions = ()  # a history handle, not something to grant
