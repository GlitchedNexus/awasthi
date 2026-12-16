"""Feature: a web app or agent gets a token for its user (authorization code + PKCE)."""

import base64
import hashlib
from datetime import timedelta
from typing import Any
from urllib.parse import parse_qs, urlparse

import pytest
from django.test import Client
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from tests.users.factories import OAuthClientFactory
from users.models import User

pytestmark = pytest.mark.django_db

VERIFIER = "a-long-random-secret-the-web-app-keeps-for-this-sign-in-0123456789"
REDIRECT_URI = "https://app.example.com/callback"


def _challenge(verifier: str) -> str:
    digest = hashlib.sha256(verifier.encode()).digest()
    return base64.urlsafe_b64encode(digest).rstrip(b"=").decode()


def _authorization(application: Any, scope: str, **extra: str) -> dict[str, str]:
    """What the web app sends the user's browser to /o/authorize/ with."""
    return {
        "response_type": "code",
        "client_id": application.client_id,
        "redirect_uri": REDIRECT_URI,
        "scope": scope,
        "state": "xyz",
        "code_challenge": _challenge(VERIFIER),
        "code_challenge_method": "S256",
        **extra,
    }


def _query(location: str) -> dict[str, list[str]]:
    return parse_qs(urlparse(location).query)


def test_authorizing_without_being_signed_in_asks_to_sign_in_first(client: Client) -> None:
    # Given a registered web app, and a browser not signed in (client)
    application = OAuthClientFactory.create()

    # When the web app sends the browser to authorize it
    response = client.get(
        reverse("oauth2_provider:authorize"),
        _authorization(application, "registry:read"),
        follow=True,
    )

    # Then the browser lands on the sign-in page, which returns to the authorization after
    assert response.redirect_chain[0][0].startswith("/accounts/login/?next=/o/authorize/")
    assert "Sign in to Sharded" in response.content.decode()


@pytest.mark.parametrize(
    ("scope", "warned"),
    [
        ("registry:read registry:write", False),
        ("registry:read registry:review", True),
    ],
)
def test_consent_page_warns_before_allowing_review_decisions(
    client: Client, user: User, scope: str, warned: bool
) -> None:
    # Given a signed-in user, and an agent asking for some scopes
    client.force_login(user)
    application = OAuthClientFactory.create(name="Review bot")

    # When the user is asked to allow it
    response = client.get(reverse("oauth2_provider:authorize"), _authorization(application, scope))

    # Then the page names the agent, and warns if it would make review decisions
    page = response.content.decode()
    assert response.status_code == 200
    assert f"Allow Review bot to use Sharded as {user.username}?" in page
    assert ("approving, rejecting and suspending" in page) is warned


@pytest.mark.parametrize(("registration_source", "shown"), [("cimd", True), ("manual", False)])
def test_consent_page_shows_where_a_self_registered_agent_comes_from(
    client: Client, user: User, registration_source: str, shown: bool
) -> None:
    # Given a signed-in user, and an agent that registered itself (CIMD), or one
    # an admin registered, both calling themselves Claude
    client.force_login(user)
    application = OAuthClientFactory.create(
        name="Claude",
        client_id="https://agent.example/oauth/client.json",
        registration_source=registration_source,
        cimd_expires_at=timezone.now() + timedelta(hours=1),  # no need to fetch it again
    )

    # When the user is asked to allow it
    response = client.get(
        reverse("oauth2_provider:authorize"), _authorization(application, "registry:read")
    )

    # Then a self-registered agent's address is shown, since it chose its own name
    page = response.content.decode()
    assert response.status_code == 200
    assert (
        "It describes itself at <code>https://agent.example/oauth/client.json</code>" in page
    ) is shown


def test_web_app_gets_a_short_lived_token_for_the_scopes_allowed(
    client: Client, user: User, api_client: APIClient
) -> None:
    # Given a signed-in user who allowed the web app to read and write
    client.force_login(user)
    application = OAuthClientFactory.create()
    allowed = client.post(
        reverse("oauth2_provider:authorize"),
        {**_authorization(application, "registry:read registry:write"), "allow": "Authorize"},
    )
    code = _query(allowed.headers["Location"])["code"][0]

    # When the web app exchanges the code, proving with PKCE that it started the sign-in
    response = api_client.post(
        reverse("oauth2_provider:token"),
        {
            "grant_type": "authorization_code",
            "code": code,
            "redirect_uri": REDIRECT_URI,
            "client_id": application.client_id,
            "code_verifier": VERIFIER,
        },
    )

    # Then it gets a 15-minute access token, and a refresh token to get the next one
    body = response.json()
    assert response.status_code == 200
    assert set(body) == {"access_token", "refresh_token", "token_type", "expires_in", "scope"}
    assert (body["token_type"], body["expires_in"], body["scope"]) == (
        "Bearer",
        900,
        "registry:read registry:write",
    )


def test_code_is_useless_without_the_pkce_secret(
    client: Client, user: User, api_client: APIClient
) -> None:
    # Given a code that someone intercepted on its way back to the web app
    client.force_login(user)
    application = OAuthClientFactory.create()
    allowed = client.post(
        reverse("oauth2_provider:authorize"),
        {**_authorization(application, "registry:read"), "allow": "Authorize"},
    )
    code = _query(allowed.headers["Location"])["code"][0]

    # When they exchange it without the verifier only the web app knows
    response = api_client.post(
        reverse("oauth2_provider:token"),
        {
            "grant_type": "authorization_code",
            "code": code,
            "redirect_uri": REDIRECT_URI,
            "client_id": application.client_id,
            "code_verifier": "a-guess-that-is-long-enough-to-be-a-valid-verifier-0123456789",
        },
    )

    # Then no token is issued
    assert response.status_code == 400
    assert response.json() == {"error": "invalid_grant"}


def test_authorization_without_pkce_is_refused(client: Client, user: User) -> None:
    # Given a signed-in user, and a web app that sends no PKCE challenge
    client.force_login(user)
    application = OAuthClientFactory.create()
    request = _authorization(application, "registry:read")
    del request["code_challenge"], request["code_challenge_method"]

    # When it asks the user to authorize it
    response = client.get(reverse("oauth2_provider:authorize"), request)

    # Then it is sent back with an error and no code
    assert response.status_code == 302
    assert _query(response.headers["Location"]) == {
        "error": ["invalid_request"],
        "error_description": ["Code challenge required."],
        "state": ["xyz"],
    }


def test_plain_pkce_is_refused(client: Client, user: User) -> None:
    # Given a web app using "plain" PKCE, which sends the secret itself
    client.force_login(user)
    application = OAuthClientFactory.create()
    request = _authorization(application, "registry:read", code_challenge_method="plain")

    # When the user allows it
    response = client.post(reverse("oauth2_provider:authorize"), {**request, "allow": "Authorize"})

    # Then it is sent back with an error and no code
    assert response.status_code == 302
    assert _query(response.headers["Location"]) == {
        "error": ["invalid_request"],
        "error_description": ['Unsupported "plain" code_challenge_method; use "S256".'],
        "state": ["xyz"],
    }
