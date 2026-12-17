"""Feature: an agent finds out how to sign in, and only its own kind of token gets it in.

The MCP endpoint (/mcp) accepts tokens this server issued for it (RFC 8707
resource=<origin>/mcp), for active users, from this origin or the web app's.
"""

from datetime import timedelta

import pytest
from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APIClient

from tests.agents.client import MCP_URL, ORIGIN, agent_token, post, tool_call
from tests.users.factories import issue_token
from users.models import User

pytestmark = pytest.mark.django_db

LIST_TOOLS = {"jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": {}}
METADATA = f"{ORIGIN}/.well-known/oauth-protected-resource/mcp"


def _challenge(error: str, description: str) -> str:
    return (
        f'Bearer realm="mcp",error="{error}",error_description="{description}",'
        f'resource_metadata="{METADATA}"'
    )


def test_an_agent_without_a_token_is_told_where_to_sign_in(api_client: APIClient) -> None:
    # Given an agent that hasn't signed in

    # When it calls the endpoint
    response = post(None, LIST_TOOLS)

    # Then it is refused, and pointed at the metadata, which names this server
    # as the place to get a token
    assert response.status_code == 401
    assert response.json() == {
        "error": "invalid_token",
        "error_description": "Sign in: this endpoint needs a bearer token.",
    }
    assert response.headers["WWW-Authenticate"] == (
        f'Bearer realm="mcp",resource_metadata="{METADATA}"'
    )
    metadata = api_client.get(
        reverse("oauth2_provider:oauth-resource-metadata-path", kwargs={"resource_path": "mcp"})
    ).json()
    assert (metadata["resource"], metadata["authorization_servers"]) == (MCP_URL, [ORIGIN])
    assert metadata["scopes_supported"] == ["registry:read", "registry:review", "registry:write"]


def test_an_agent_with_a_token_for_this_endpoint_gets_in(user: User) -> None:
    # Given an agent whose token was issued for /mcp

    # When it lists the tools
    response = post(agent_token(user, "registry:read"), LIST_TOOLS)

    # Then it gets them
    assert response.status_code == 200
    assert "list_applications" in {tool["name"] for tool in response.json()["result"]["tools"]}


@pytest.mark.parametrize(
    ("resource", "description"),
    [
        (None, "This token wasn't issued for this endpoint."),
        (f"{ORIGIN}/api", "The access token is not valid for this resource."),
    ],
)
def test_tokens_for_the_rest_api_are_refused(
    user: User, resource: str | None, description: str
) -> None:
    # Given a token for the REST API: unrestricted (the web app's), or for /api
    token = agent_token(user, "registry:read", resource=resource)

    # When an agent uses it here
    response = post(token, LIST_TOOLS)

    # Then it is refused: a token taken from elsewhere can't be replayed here
    assert response.status_code == 401
    assert response.json() == {"error": "invalid_token", "error_description": description}
    assert response.headers["WWW-Authenticate"] == _challenge("invalid_token", description)


def test_a_deactivated_users_agent_is_refused(user: User) -> None:
    # Given an agent connected by a user who was then deactivated
    token = agent_token(user, "registry:read")
    user.is_active = False
    user.save()

    # When it calls the endpoint
    response = post(token, LIST_TOOLS)

    # Then it is refused
    assert response.status_code == 401
    assert response.json() == {
        "error": "invalid_token",
        "error_description": "The access token is invalid.",
    }


def test_an_expired_token_is_refused(user: User) -> None:
    # Given an agent whose token expired
    token = agent_token(user, "registry:read", expires_in=timedelta(seconds=-1))

    # When it calls the endpoint
    response = post(token, LIST_TOOLS)

    # Then it is refused, so it refreshes the token
    assert response.status_code == 401
    assert response.json()["error"] == "invalid_token"


def test_a_disconnected_agent_is_refused(auth_client: APIClient, user: User) -> None:
    # Given I connected Claude, then disconnected it in the web app
    token = agent_token(user, "registry:read")
    claude = auth_client.get(reverse("v1:users:agent-list")).json()["results"][0]
    auth_client.delete(reverse("v1:users:agent-detail", kwargs={"pk": claude["id"]}))

    # When Claude calls the endpoint
    response = post(token, LIST_TOOLS)

    # Then it is refused
    assert response.status_code == 401


@pytest.mark.parametrize(
    ("tool", "scope"),
    [("register_application", "registry:write"), ("record_decision", "registry:review")],
)
def test_a_tool_needing_another_scope_is_refused_naming_it(
    user: User, tool: str, scope: str
) -> None:
    # Given an agent the user allowed only to read
    token = agent_token(user, "registry:read")

    # When it calls a tool that needs more
    response = post(token, tool_call(tool))

    # Then it is refused with the scope to ask the user for
    description = f"This token doesn't have the {scope} scope, which {tool} needs."
    assert response.status_code == 403
    assert response.json() == {"error": "insufficient_scope", "error_description": description}
    assert response.headers["WWW-Authenticate"] == (
        f'Bearer realm="mcp",error="insufficient_scope",scope="{scope}",'
        f'resource_metadata="{METADATA}"'
    )


def test_a_batch_is_refused_if_any_call_needs_a_missing_scope(user: User) -> None:
    # Given an agent allowed only to read
    token = agent_token(user, "registry:read")

    # When it sends a read and a write together
    response = post(token, [tool_call("list_teams"), tool_call("add_team_member")])

    # Then the whole request is refused
    assert response.status_code == 403


@override_settings(CORS_ALLOWED_ORIGINS=["https://app.example.com"])
@pytest.mark.parametrize(
    ("origin", "status"),
    [(ORIGIN, 200), ("https://app.example.com", 200), ("https://evil.example", 403)],
)
def test_browsers_may_call_only_from_this_server_or_the_web_app(
    user: User, origin: str, status: int
) -> None:
    # Given an agent's token, used from a web page at origin

    # When the page calls the endpoint
    response = post(agent_token(user, "registry:read"), LIST_TOOLS, headers={"Origin": origin})

    # Then only this server's and the web app's pages get through
    assert response.status_code == status


def test_a_foreign_origin_is_told_why(user: User) -> None:
    # Given a page on another site holding a token (e.g. after DNS rebinding)

    # When it calls the endpoint
    response = post(
        agent_token(user, "registry:read"), LIST_TOOLS, headers={"Origin": "https://evil.example"}
    )

    # Then it is refused
    assert response.json() == {
        "error": "invalid_request",
        "error_description": "Requests from https://evil.example aren't allowed.",
    }


def test_an_unknown_host_is_refused(user: User) -> None:
    # Given a request for a host name this server doesn't serve

    # When it reaches the endpoint
    response = post(agent_token(user, "registry:read"), LIST_TOOLS, base_url="http://evil.example")

    # Then it is refused, like any Django request for that host
    assert response.status_code == 400
    assert response.json() == {
        "error": "invalid_request",
        "error_description": "This host isn't served here.",
    }


def test_an_oversized_request_is_refused(user: User) -> None:
    # Given an agent sending a huge request

    # When it posts it
    response = post(agent_token(user, "registry:read"), {"padding": "x" * (1024 * 1024)})

    # Then it is refused before anything reads it
    assert response.status_code == 413
    assert response.json() == {
        "error": "invalid_request",
        "error_description": "The request is too large.",
    }


def test_an_agent_learns_what_the_server_is(user: User) -> None:
    # Given a connected agent

    # When it starts a session
    response = post(
        agent_token(user, "registry:read"),
        {
            "jsonrpc": "2.0",
            "id": 1,
            "method": "initialize",
            "params": {
                "protocolVersion": "2025-11-25",
                "capabilities": {},
                "clientInfo": {"name": "test", "version": "1"},
            },
        },
    )

    # Then the server introduces itself, and how to work with it
    result = response.json()["result"]
    assert (result["serverInfo"]["name"], result["serverInfo"]["title"]) == ("sharded", "Sharded")
    assert result["instructions"].startswith("Sharded is a registry of a company's applications")


def test_calling_an_unknown_tool_gets_past_the_gate(user: User) -> None:
    # Given an agent allowed only to read

    # When it calls a tool that doesn't exist
    response = post(agent_token(user, "registry:read"), tool_call("delete_everything"))

    # Then the gate lets the server answer that there's no such tool
    assert response.status_code == 200
    assert "delete_everything" in response.text


def test_tools_say_which_are_safe_and_which_need_confirming(user: User) -> None:
    # Given a connected agent

    # When it lists the tools
    tools = post(agent_token(user, "registry:read"), LIST_TOOLS).json()["result"]["tools"]

    # Then each has a title; reads are marked read-only, and recording a
    # decision as destructive
    titles = {tool["name"]: tool["title"] for tool in tools}
    assert (titles["list_applications"], titles["record_decision"]) == (
        "List applications",
        "Decide on an application",
    )
    hints = {
        tool["name"]: (tool["annotations"]["readOnlyHint"], tool["annotations"]["destructiveHint"])
        for tool in tools
    }
    assert hints == {
        "list_applications": (True, False),
        "get_application": (True, False),
        "register_application": (False, False),
        "update_application": (False, False),
        "submit_application": (False, False),
        "withdraw_application": (False, False),
        "my_review_queue": (True, False),
        "record_decision": (False, True),
        "list_teams": (True, False),
        "get_team": (True, False),
        "add_team_member": (False, False),
        "change_member_role": (False, False),
    }


def test_rest_api_tokens_still_work_on_the_rest_api(user: User) -> None:
    # Given the web app's token (no resource)
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {issue_token(user=user, scope='registry:read')}")

    # When it calls the REST API
    response = client.get(reverse("v1:users:user-me"))

    # Then it works there
    assert response.status_code == 200
