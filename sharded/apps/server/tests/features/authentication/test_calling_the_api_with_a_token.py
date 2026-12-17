"""Feature: the API accepts only valid bearer tokens issued for it, within their scopes."""

from datetime import timedelta

import pytest
from django.urls import reverse
from rest_framework.test import APIClient

from tests.conftest import TokenClient
from tests.users.factories import OAuthClientFactory, UserFactory, issue_token
from users.models import User

pytestmark = pytest.mark.django_db

ME = "v1:users:user-me"
METADATA = "http://testserver/.well-known/oauth-protected-resource/api"
INVALID_TOKEN = (
    'Bearer realm="api",error="invalid_token",'
    f'error_description="The access token is invalid.",resource_metadata="{METADATA}"'
)


def _bearer(token: str) -> APIClient:
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client


def test_request_without_a_token_is_pointed_at_where_to_get_one(api_client: APIClient) -> None:
    # Given a client with no token (api_client)

    # When it asks who is signed in
    response = api_client.get(reverse(ME))

    # Then it is refused, and pointed at the API's metadata (which names the
    # authorization server that issues tokens for it)
    assert response.status_code == 401
    assert response.json() == {"detail": "Authentication credentials were not provided."}
    assert response.headers["WWW-Authenticate"] == (
        f'Bearer realm="api",resource_metadata="{METADATA}"'
    )


def test_expired_token_is_rejected() -> None:
    # Given a token that expired a minute ago
    user = UserFactory.create()
    token = issue_token(user=user, scope="registry:read", expires_in=timedelta(minutes=-1))

    # When a client uses it
    response = _bearer(token).get(reverse(ME))

    # Then it is refused as invalid
    assert response.status_code == 401
    assert response.headers["WWW-Authenticate"] == (
        'Bearer realm="api",error="invalid_token",'
        f'error_description="The access token has expired.",resource_metadata="{METADATA}"'
    )


def test_token_of_a_deactivated_user_stops_working_at_once(user: User) -> None:
    # Given a token whose user has since been deactivated
    token = issue_token(user=user, scope="registry:read")
    user.is_active = False
    user.save()

    # When a client uses it
    response = _bearer(token).get(reverse(ME))

    # Then it is refused, exactly as a token the server doesn't know
    assert response.status_code == 401
    assert response.json() == {"detail": "Authentication credentials were not provided."}
    assert response.headers["WWW-Authenticate"] == INVALID_TOKEN


@pytest.mark.parametrize(
    ("resource", "status"),
    [
        (["http://testserver/api"], 200),  # issued for the API
        (["http://testserver/mcp"], 401),  # issued for another resource (the MCP server)
    ],
)
def test_token_restricted_to_a_resource_works_only_there(
    user: User, resource: list[str], status: int
) -> None:
    # Given a token issued for one resource (RFC 8707)
    token = issue_token(user=user, scope="registry:read", resource=resource)

    # When a client uses it on the API
    response = _bearer(token).get(reverse(ME))

    # Then the API accepts it only if it was issued for the API
    assert response.status_code == status


def test_token_without_the_needed_scope_is_told_which_one_it_needs(
    token_client: TokenClient,
) -> None:
    # Given a token the user allowed to write but not to read
    client = token_client("registry:write")

    # When it reads something
    response = client.get(reverse(ME))

    # Then it is refused, with the scope to ask for
    assert response.status_code == 403
    assert response.json() == {"detail": "This token doesn't have the registry:read scope."}
    assert response.headers["WWW-Authenticate"] == (
        'Bearer realm="api",error="insufficient_scope",scope="registry:read",'
        f'resource_metadata="{METADATA}"'
    )


def test_unknown_token_is_rejected() -> None:
    # Given a token this server never issued
    OAuthClientFactory.create()

    # When a client uses it
    response = _bearer("not-a-real-token").get(reverse(ME))

    # Then it is refused as invalid
    assert response.status_code == 401
    assert response.json() == {"detail": "Authentication credentials were not provided."}
    assert response.headers["WWW-Authenticate"] == INVALID_TOKEN
