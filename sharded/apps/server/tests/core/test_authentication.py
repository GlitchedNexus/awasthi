"""Tests for core/authentication.py: what the API records about who made a change."""

import pghistory
import pytest
from django.apps import apps
from rest_framework.test import APIRequestFactory

from core.authentication import OAuth2Authentication
from tests.teams.factories import TeamFactory
from tests.users.factories import OAuthClientFactory, issue_token
from users.models import User

pytestmark = pytest.mark.django_db

TeamEvent = apps.get_model("teams", "TeamEvent")


def _change_made_with(token: str) -> dict[str, object]:
    """Authenticate a write with ``token``, change a team, return the change's context."""
    request = APIRequestFactory().post("/", HTTP_AUTHORIZATION=f"Bearer {token}")
    # What HistoryMiddleware opens around every write, before DRF authenticates.
    with pghistory.context(user=None, url="/api/v1/teams/"):
        OAuth2Authentication().authenticate(request)
        team = TeamFactory.create()
    metadata: dict[str, object] = TeamEvent.objects.get(pgh_obj_id=team.pk).pgh_context.metadata
    return metadata


def test_a_change_records_the_user_and_the_client_acting_for_them(user: User) -> None:
    client = OAuthClientFactory.create(name="Claude")
    token = issue_token(user=user, scope="registry:write", application=client)

    assert _change_made_with(token) == {
        "user": user.pk,
        "url": "/api/v1/teams/",
        "client": "Claude",
        "client_id": client.client_id,
    }


def test_a_token_without_a_client_records_only_the_user(user: User) -> None:
    token = issue_token(user=user, scope="registry:write")

    assert _change_made_with(token) == {"user": user.pk, "url": "/api/v1/teams/"}


def test_a_token_of_a_deactivated_user_records_no_one(user: User) -> None:
    token = issue_token(user=user, scope="registry:write")
    user.is_active = False
    user.save()

    assert _change_made_with(token) == {"user": None, "url": "/api/v1/teams/"}
