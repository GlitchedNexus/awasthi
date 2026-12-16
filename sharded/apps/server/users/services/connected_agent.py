from django.db import transaction
from django.utils import timezone
from oauth2_provider.models import AccessToken, Grant, RefreshToken

from users.models import OAuthClient, User


def disconnect_agent(*, user: User, client: OAuthClient) -> None:
    """Revoke everything ``client`` holds for ``user``: tokens and unused codes.

    Its next request is refused (401). To act for the user again, it must ask
    them again on the consent page. Other users' connections are untouched.
    """
    with transaction.atomic():
        # Revoked, not deleted: a revoked refresh token presented again is how
        # django-oauth-toolkit spots a stolen one. Earlier revocations keep their time.
        RefreshToken.objects.filter(user=user, application=client, revoked__isnull=True).update(
            revoked=timezone.now()
        )
        # Deleting them also unlinks them from their refresh tokens (SET_NULL).
        AccessToken.objects.filter(user=user, application=client).delete()
        Grant.objects.filter(user=user, application=client).delete()
