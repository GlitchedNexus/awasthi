"""Command-line agents sign in through a port on the user's own machine (RFC 8252)."""

import base64
import hashlib
from urllib.parse import parse_qs, urlsplit

import pytest
from django.test import Client
from django.urls import reverse

from tests.users.factories import OAuthClientFactory
from users.models import User

pytestmark = pytest.mark.django_db

VERIFIER = "a-long-random-secret-the-agent-keeps-for-this-sign-in-0123456789"


def _allow(client: Client, registered: str, redirect_uri: str) -> tuple[int, str]:
    """A signed-in user allows an agent registered with ``registered`` to read.

    Returns the response's status and where it sends the browser ("" if nowhere).
    """
    application = OAuthClientFactory.create(redirect_uris=registered)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(VERIFIER.encode()).digest())
    response = client.post(
        reverse("oauth2_provider:authorize"),
        {
            "response_type": "code",
            "client_id": application.client_id,
            "redirect_uri": redirect_uri,
            "scope": "registry:read",
            "state": "xyz",
            "code_challenge": challenge.rstrip(b"=").decode(),
            "code_challenge_method": "S256",
            "allow": "Authorize",
        },
    )
    return response.status_code, response.headers.get("Location", "")


@pytest.mark.parametrize(
    ("registered", "listening_on"),
    [
        ("http://127.0.0.1/callback", "http://127.0.0.1:53117/callback"),
        ("http://[::1]/callback", "http://[::1]:53117/callback"),
        # Many command-line agents sign in through localhost.
        ("http://localhost/callback", "http://localhost:53117/callback"),
    ],
)
def test_an_agent_gets_its_code_on_a_port_of_the_users_machine(
    client: Client, user: User, registered: str, listening_on: str
) -> None:
    # Given a signed-in user, and an agent listening on a port it picked just now
    client.force_login(user)

    # When the user allows it
    status, sent_to = _allow(client, registered, listening_on)

    # Then the code is sent to that port, over plain http, on the user's machine
    location = urlsplit(sent_to)
    assert status == 302
    assert f"{location.scheme}://{location.netloc}{location.path}" == listening_on
    assert set(parse_qs(location.query)) == {"code", "state", "iss"}


@pytest.mark.parametrize(
    ("registered", "redirect_uri"),
    [
        # Plain http anywhere but the user's machine: the code could be read on the way.
        ("http://app.example.com/callback", "http://app.example.com/callback"),
        ("http://127.0.0.1.example.com/callback", "http://127.0.0.1.example.com/callback"),
        # On the user's machine, but not where the agent registered.
        ("http://127.0.0.1/callback", "http://127.0.0.1:53117/elsewhere"),
    ],
)
def test_a_code_is_never_sent_anywhere_else_over_http(
    client: Client, user: User, registered: str, redirect_uri: str
) -> None:
    # Given a signed-in user, and a client registered with an http redirect URI

    # When the user allows it
    client.force_login(user)
    refused = _allow(client, registered, redirect_uri)

    # Then no code is sent: the browser stays here, on an error page
    assert refused == (400, "")
