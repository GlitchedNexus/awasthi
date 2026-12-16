"""Tests for agents/tools/base.py."""

from collections.abc import Iterator
from typing import Any

import pytest
from django.apps import apps
from mcp.server.mcpserver.exceptions import ToolError
from oauth2_provider.models import AccessToken

from agents.tools.base import Caller, _call, current_caller, page_of, validation_message
from teams.models import Team
from teams.serializers import TeamSerializer
from tests.teams.factories import TeamFactory
from tests.users.factories import OAuthClientFactory, issue_token
from users.models import User

pytestmark = pytest.mark.django_db

TeamEvent = apps.get_model("teams", "TeamEvent")


def _token(user: User, scope: str, *, client: Any = None) -> Any:
    """The user's one access token, as the gate would load it."""
    issue_token(user=user, scope=scope, application=client)
    return AccessToken.objects.get(user=user)


@pytest.fixture
def signed_in(user: User) -> Iterator[Caller]:
    caller = Caller(user=user, token=_token(user, "registry:read registry:write"))
    reset = current_caller.set(caller)
    yield caller
    current_caller.reset(reset)


def _create_team() -> dict[str, Any]:
    return {"slug": TeamFactory.create(slug="payments").slug}


# --- validation_message ---------------------------------------------------------------


@pytest.mark.parametrize(
    ("detail", "message"),
    [
        ({"code": ["Taken."], "name": ["Required."]}, "code: Taken.; name: Required."),
        ({"non_field_errors": ["Pick one."]}, "Pick one."),
        (["One.", "Two."], "One. Two."),
        ({"user": {"username": ["Unknown."]}}, "user: username: Unknown."),
        ("Plain.", "Plain."),
    ],
)
def test_validation_message_reads_as_one_line(detail: Any, message: str) -> None:
    assert validation_message(detail) == message


# --- Caller.history_context -----------------------------------------------------------------


def test_history_names_the_client(user: User) -> None:
    client = OAuthClientFactory.create(name="Claude")
    caller = Caller(user=user, token=_token(user, "registry:read", client=client))

    assert caller.history_context("list_teams") == {
        "user": user.pk,
        "url": "/mcp",
        "tool": "list_teams",
        "client": "Claude",
        "client_id": client.client_id,
    }


def test_history_without_a_client_names_only_the_user(user: User) -> None:
    caller = Caller(user=user, token=_token(user, "registry:read"))

    assert caller.history_context("list_teams") == {
        "user": user.pk,
        "url": "/mcp",
        "tool": "list_teams",
    }


# --- _call ------------------------------------------------------------------------------------


def test_a_tool_refuses_a_token_without_its_scope(signed_in: Caller) -> None:
    with pytest.raises(ToolError, match=r"^This token doesn't have the registry:review scope\.$"):
        _call(_create_team, "registry:review", False, {})

    assert not Team.objects.exists()


@pytest.mark.parametrize(("read_only", "tool"), [(False, "_create_team"), (True, None)])
def test_only_changing_tools_record_who_changed_what(
    signed_in: Caller, read_only: bool, tool: str | None
) -> None:
    _call(_create_team, "registry:write", read_only, {})

    event = TeamEvent.objects.get()
    metadata = event.pgh_context.metadata if event.pgh_context else {}
    assert metadata.get("tool") == tool


# --- page_of ------------------------------------------------------------------------------


@pytest.mark.parametrize("number", [0, 2])
def test_a_page_that_doesnt_exist_is_explained(signed_in: Caller, number: int) -> None:
    TeamFactory.create()

    with pytest.raises(ToolError, match=r"^page: there are 1 page\(s\)\.$"):
        page_of(Team.objects.order_by("slug"), number, TeamSerializer)
