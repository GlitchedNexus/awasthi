import secrets
from datetime import timedelta
from typing import Any

import factory
from django.utils import timezone
from oauth2_provider.models import AccessToken, Application, RefreshToken, set_token_value

from users.models import User


class UserFactory(factory.django.DjangoModelFactory[User]):
    class Meta:
        model = User
        skip_postgeneration_save = True

    username = factory.Sequence(lambda n: f"user{n}")
    email = factory.LazyAttribute(lambda o: f"{o.username}@example.com")
    password = factory.django.Password("password")


class OAuthClientFactory(factory.django.DjangoModelFactory[Any]):  # Application is untyped
    """A registered OAuth client: a public web app using authorization code + PKCE."""

    class Meta:
        model = Application

    name = factory.Sequence(lambda n: f"Client {n}")
    client_type = Application.CLIENT_PUBLIC
    authorization_grant_type = Application.GRANT_AUTHORIZATION_CODE
    redirect_uris = "https://app.example.com/callback"


def issue_token(
    *,
    user: User,
    scope: str,
    application: Any = None,
    resource: list[str] | None = None,
    expires_in: timedelta = timedelta(minutes=15),
) -> str:
    """Save an access token for ``user`` and return its raw value (stored hashed)."""
    raw = secrets.token_urlsafe(32)
    token = AccessToken(
        user=user,
        application=application,
        scope=scope,
        resource=resource or [],
        expires=timezone.now() + expires_in,
    )
    set_token_value(token, raw)
    token.save()
    return raw


def issue_refresh_token(*, user: User, application: Any, revoked: bool = False) -> Any:
    """Save a refresh token for ``user`` (with no access token) and return it."""
    token = RefreshToken(
        user=user, application=application, revoked=timezone.now() if revoked else None
    )
    set_token_value(token, secrets.token_urlsafe(32))
    token.save()
    return token
