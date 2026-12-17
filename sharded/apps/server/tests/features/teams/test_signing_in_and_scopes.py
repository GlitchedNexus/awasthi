"""Feature: teams and members need a signed-in client, and writing needs the write scope."""

import pytest
from django.urls import reverse
from rest_framework.test import APIClient

from tests.conftest import TokenClient
from tests.teams.factories import TeamMembershipFactory

pytestmark = pytest.mark.django_db

TEAM = {"slug": "platform"}
MEMBERS = {"team_slug": "platform"}
MEMBER = {"team_slug": "platform", "pk": 1}

ENDPOINTS = [
    ("get", "v1:teams:team-list", {}),
    ("post", "v1:teams:team-list", {}),
    ("get", "v1:teams:team-detail", TEAM),
    ("patch", "v1:teams:team-detail", TEAM),
    ("get", "v1:teams:team-membership-list", MEMBERS),
    ("post", "v1:teams:team-membership-list", MEMBERS),
    ("patch", "v1:teams:team-membership-detail", MEMBER),
    ("delete", "v1:teams:team-membership-detail", MEMBER),
    ("get", "v1:users:user-list", {}),
]


@pytest.mark.parametrize(("method", "name", "kwargs"), ENDPOINTS)
def test_requests_without_a_token_are_refused(
    api_client: APIClient, method: str, name: str, kwargs: dict[str, object]
) -> None:
    # Given a client that isn't signed in (api_client)

    # When it calls the endpoint
    response = getattr(api_client, method)(reverse(name, kwargs=kwargs))

    # Then it is asked to authenticate
    assert response.status_code == 401
    assert response.json() == {"detail": "Authentication credentials were not provided."}


@pytest.mark.parametrize(("method", "name", "kwargs"), [e for e in ENDPOINTS if e[0] != "get"])
def test_a_read_only_token_cannot_change_anything(
    token_client: TokenClient, method: str, name: str, kwargs: dict[str, object]
) -> None:
    # Given a team, and an app the user allowed only to read
    TeamMembershipFactory.create(team__slug="platform")
    client = token_client("registry:read")

    # When the app tries a change
    response = getattr(client, method)(reverse(name, kwargs=kwargs), {})

    # Then it is refused for want of the write scope, before anything else is checked
    assert response.status_code == 403
    assert response.json() == {"detail": "This token doesn't have the registry:write scope."}
