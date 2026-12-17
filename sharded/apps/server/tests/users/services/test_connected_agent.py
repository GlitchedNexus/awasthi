"""Tests for users/services/connected_agent.py."""

from datetime import timedelta

import pytest
from django.utils import timezone
from oauth2_provider.models import AccessToken, Grant, RefreshToken

from tests.users.factories import (
    OAuthClientFactory,
    UserFactory,
    issue_refresh_token,
    issue_token,
)
from users.models import OAuthClient, User
from users.services import disconnect_agent

pytestmark = pytest.mark.django_db


def _grant(user: User, client: OAuthClient) -> None:
    Grant.objects.create(
        user=user,
        application=client,
        code=f"code-{user.pk}-{client.pk}",
        expires=timezone.now() + timedelta(minutes=1),
        redirect_uri="https://app.example.com/callback",
    )


def _holdings(user: User, client: OAuthClient) -> tuple[int, int, int]:
    """(access tokens, unrevoked refresh tokens, grants) ``client`` holds for ``user``."""
    return (
        AccessToken.objects.filter(user=user, application=client).count(),
        RefreshToken.objects.filter(user=user, application=client, revoked=None).count(),
        Grant.objects.filter(user=user, application=client).count(),
    )


def _give_everything(user: User, client: OAuthClient) -> None:
    issue_token(user=user, scope="registry:read", application=client)
    issue_refresh_token(user=user, application=client)
    _grant(user, client)


def test_disconnecting_revokes_the_clients_tokens_and_codes(user: User) -> None:
    client = OAuthClientFactory.create()
    _give_everything(user, client)

    disconnect_agent(user=user, client=client)

    assert _holdings(user, client) == (0, 0, 0)
    assert list(OAuthClient.objects.connected_to(user)) == []


def test_revoked_refresh_tokens_are_kept_for_reuse_detection(user: User) -> None:
    client = OAuthClientFactory.create()
    refresh = issue_refresh_token(user=user, application=client)
    before = timezone.now()

    disconnect_agent(user=user, client=client)

    refresh.refresh_from_db()
    assert before <= refresh.revoked <= timezone.now()


def test_an_earlier_revocation_keeps_its_time(user: User) -> None:
    client = OAuthClientFactory.create()
    refresh = issue_refresh_token(user=user, application=client, revoked=True)
    revoked_at = refresh.revoked

    disconnect_agent(user=user, client=client)

    refresh.refresh_from_db()
    assert refresh.revoked == revoked_at


def test_other_users_and_other_clients_stay_connected(user: User) -> None:
    client, other_client = OAuthClientFactory.create_batch(2)
    other_user = UserFactory.create()
    _give_everything(user, other_client)
    _give_everything(other_user, client)

    disconnect_agent(user=user, client=client)

    assert (_holdings(user, other_client), _holdings(other_user, client)) == (
        (1, 1, 1),
        (1, 1, 1),
    )
