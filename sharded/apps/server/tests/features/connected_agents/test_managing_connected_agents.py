"""Feature: users see the apps and agents they connected, and disconnect them."""

from datetime import timedelta
from typing import Any

import pytest
from django.urls import reverse
from oauth2_provider.models import AccessToken
from rest_framework.test import APIClient

from tests.conftest import api_datetime
from tests.users.factories import OAuthClientFactory, UserFactory, issue_token
from users.models import User

pytestmark = pytest.mark.django_db

LIST = "v1:users:agent-list"


def _detail(client: Any) -> str:  # an untyped django-oauth-toolkit Application
    return reverse("v1:users:agent-detail", kwargs={"pk": client.pk})


def _client_with(token: str) -> APIClient:
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client


def test_i_see_the_agents_i_connected(auth_client: APIClient, user: User) -> None:
    # Given I connected Claude (it may read and write), and an expired token of
    # another agent; someone else connected a third
    claude = OAuthClientFactory.create(name="Claude")
    issue_token(user=user, scope="registry:write registry:read", application=claude)
    stale = OAuthClientFactory.create(name="Stale")
    issue_token(user=user, scope="registry:read", application=stale, expires_in=timedelta(0))
    theirs = OAuthClientFactory.create(name="Theirs")
    issue_token(user=UserFactory.create(), scope="registry:read", application=theirs)

    # When I list my connected agents
    response = auth_client.get(reverse(LIST))

    # Then I see Claude only, and what it may do
    token = AccessToken.objects.get(user=user, application=claude)
    assert response.status_code == 200
    assert response.json()["results"] == [
        {
            "id": claude.pk,
            "name": "Claude",
            "client_id": claude.client_id,
            "scopes": ["registry:read", "registry:write"],
            "last_active_at": api_datetime(token.created),
        }
    ]


def test_agents_are_listed_by_name(auth_client: APIClient, user: User) -> None:
    # Given I connected Zed, then Claude
    issue_token(user=user, scope="registry:read", application=OAuthClientFactory.create(name="Zed"))
    issue_token(
        user=user, scope="registry:read", application=OAuthClientFactory.create(name="Claude")
    )

    # When I list my connected agents
    results = auth_client.get(reverse(LIST)).json()["results"]

    # Then they are in name order
    assert [agent["name"] for agent in results] == ["Claude", "Zed"]


def test_a_disconnected_agent_is_refused_at_once(auth_client: APIClient, user: User) -> None:
    # Given I connected Claude
    claude = OAuthClientFactory.create(name="Claude")
    agent = _client_with(issue_token(user=user, scope="registry:read", application=claude))

    # When I disconnect it
    response = auth_client.delete(_detail(claude))

    # Then it is gone from my list, and its token no longer works
    assert response.status_code == 204
    assert auth_client.get(reverse(LIST)).json()["results"] == []
    assert agent.get(reverse("v1:users:user-me")).status_code == 401


def test_i_cannot_disconnect_someone_elses_agent(auth_client: APIClient) -> None:
    # Given someone else connected Claude
    claude = OAuthClientFactory.create(name="Claude")
    agent = _client_with(
        issue_token(user=UserFactory.create(), scope="registry:read", application=claude)
    )

    # When I try to disconnect it
    response = auth_client.delete(_detail(claude))

    # Then it isn't found, and their agent keeps working
    assert response.status_code == 404
    assert agent.get(reverse("v1:users:user-me")).status_code == 200
