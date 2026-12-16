"""Changes to OAuth clients are recorded, without their secrets (users/models/oauth_history.py)."""

import hashlib
from collections.abc import Callable
from datetime import timedelta
from typing import Any

import pytest
from django.apps import apps
from oauth2_provider.models import AccessToken

from tests.users.factories import (
    OAuthClientFactory,
    UserFactory,
    issue_refresh_token,
    issue_token,
)
from users.models import OAuthClient, User

pytestmark = pytest.mark.django_db

OAuthClientEvent = apps.get_model("users", "OAuthClientEvent")


def test_registering_and_changing_a_client_is_recorded() -> None:
    client = OAuthClientFactory.create(name="Web app")
    client.name = "Sharded web"
    client.save()

    assert list(
        OAuthClientEvent.objects.filter(pgh_obj_id=client.pk)
        .order_by("pgh_id")
        .values_list("pgh_label", "name")
    ) == [("insert", "Web app"), ("update", "Sharded web")]


@pytest.mark.parametrize("field", ["client_secret", "updated", "cimd_expires_at"])
def test_secrets_and_bookkeeping_are_not_recorded(field: str) -> None:
    assert field not in {f.name for f in OAuthClientEvent._meta.get_fields()}


# --- OAuthClient.objects.connected_to() ----------------------------------------------


def _connected(user: User) -> list[str]:
    return list(OAuthClient.objects.connected_to(user).values_list("name", flat=True))


def _live_access_token(user: User, client: Any) -> None:
    issue_token(user=user, scope="registry:read", application=client)


def _expired_access_token(user: User, client: Any) -> None:
    issue_token(
        user=user, scope="registry:read", application=client, expires_in=timedelta(seconds=-1)
    )


def _live_refresh_token(user: User, client: Any) -> None:
    issue_refresh_token(user=user, application=client)


def _revoked_refresh_token(user: User, client: Any) -> None:
    issue_refresh_token(user=user, application=client, revoked=True)


@pytest.mark.parametrize(
    ("given", "connected"),
    [
        (_live_access_token, True),
        (_live_refresh_token, True),
        (_expired_access_token, False),
        (_revoked_refresh_token, False),
    ],
)
def test_a_client_is_connected_while_it_holds_a_working_token(
    user: User, given: Callable[[User, Any], None], connected: bool
) -> None:
    client = OAuthClientFactory.create(name="Claude")
    given(user, client)

    assert _connected(user) == (["Claude"] if connected else [])


@pytest.mark.parametrize("given", [_live_access_token, _live_refresh_token])
def test_other_users_tokens_do_not_connect_a_client(
    user: User, given: Callable[[User, Any], None]
) -> None:
    given(UserFactory.create(), OAuthClientFactory.create())

    assert _connected(user) == []


@pytest.mark.parametrize("given", [_live_access_token, _live_refresh_token])
def test_a_token_connects_only_its_own_client(
    user: User, given: Callable[[User, Any], None]
) -> None:
    OAuthClientFactory.create(name="Idle")
    given(user, OAuthClientFactory.create(name="Claude"))

    assert _connected(user) == ["Claude"]


def test_scope_and_activity_come_from_the_newest_access_token(user: User) -> None:
    client = OAuthClientFactory.create()
    issue_token(user=user, scope="registry:read", application=client)
    newest = issue_token(user=user, scope="registry:read registry:write", application=client)
    # Another user's newer token for the same client doesn't count.
    issue_token(user=UserFactory.create(), scope="registry:review", application=client)

    connected = OAuthClient.objects.connected_to(user).get()

    token = AccessToken.objects.get(token_checksum=_checksum(newest))
    assert (connected.last_scope, connected.last_active_at) == (
        "registry:read registry:write",
        token.created,
    )


def test_a_client_with_only_a_refresh_token_has_no_activity_yet(user: User) -> None:
    _live_refresh_token(user, OAuthClientFactory.create())

    connected = OAuthClient.objects.connected_to(user).get()

    assert (connected.last_scope, connected.last_active_at) == (None, None)


def _checksum(raw: str) -> str:
    # How django-oauth-toolkit finds a token it stores hashed.
    return hashlib.sha256(raw.encode()).hexdigest()
