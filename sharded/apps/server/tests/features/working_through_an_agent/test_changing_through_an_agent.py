"""Feature: an agent changes teams and applications as its user, under the same rules.

Every change it makes is recorded as the user's, through that agent and tool.
"""

from typing import Any

import pytest
from django.apps import apps
from oauth2_provider.models import Application as OAuthApplication

from registry.models import Application, ApplicationStatus
from teams.models import Team, TeamMembership, TeamRole
from tests.agents.client import agent_token, call_tool, error_text
from tests.registry.factories import ApplicationFactory
from tests.teams.factories import TeamMembershipFactory
from tests.users.factories import UserFactory
from users.models import User

pytestmark = pytest.mark.django_db

S = ApplicationStatus
ApplicationEvent = apps.get_model("registry", "ApplicationEvent")
TeamMembershipEvent = apps.get_model("teams", "TeamMembershipEvent")


def _my_team(user: User, role: TeamRole = TeamRole.MAINTAINER) -> Team:
    """A team called payments with ``user`` in it, and ada as an active member."""
    team = TeamMembershipFactory.create(user=user, role=role, team__slug="payments").team
    TeamMembershipFactory.create(team=team, user__username="ada", role=TeamRole.MEMBER)
    return team


def _write(user: User, tool: str, **arguments: object) -> dict[str, Any]:
    result = call_tool(agent_token(user, "registry:read registry:write"), tool, arguments)
    assert not result.is_error, error_text(result)
    content: dict[str, Any] = result.structured_content or {}
    return content


def _refused(user: User, tool: str, **arguments: object) -> str:
    result = call_tool(agent_token(user, "registry:read registry:write"), tool, arguments)
    return error_text(result).removeprefix(f"Error executing tool {tool}: ")


def test_an_agent_registers_an_application_and_history_names_it(user: User) -> None:
    # Given a team I maintain, with ada in it
    _my_team(user)

    # When my agent registers an application for it
    created = _write(
        user,
        "register_application",
        code="billing-api",
        name="Billing API",
        owner_team="payments",
        technical_contact="ada",
        criticality="high",
        description="Bills customers.",
        repository_url="https://git.example.com/billing",
    )

    # Then it is a draft of my team, and the history says I did it through Claude
    application = Application.objects.get(code="billing-api")
    event = ApplicationEvent.objects.get(pgh_obj_id=application.pk)
    assert (created["status"], created["owner_team"], created["description"]) == (
        "draft",
        "payments",
        "Bills customers.",
    )
    assert created["repository_url"] == "https://git.example.com/billing"
    assert event.pgh_context.metadata == {
        "user": user.pk,
        "url": "/mcp",
        "tool": "register_application",
        "client": "Claude",
        "client_id": OAuthApplication.objects.get(name="Claude").client_id,
    }


@pytest.mark.parametrize(
    ("arguments", "message"),
    [
        ({"code": "kube-system"}, "code: This code is reserved by Kubernetes."),
        ({"owner_team": "nope"}, "owner_team: Object with slug=nope does not exist."),
        ({"criticality": "extreme"}, 'criticality: "extreme" is not a valid choice.'),
        (
            {"technical_contact": UserFactory.build(username="outsider").username},
            "technical_contact: Object with username=outsider does not exist.",
        ),
    ],
)
def test_an_agent_is_told_which_detail_is_wrong(
    user: User, arguments: dict[str, str], message: str
) -> None:
    # Given a team I maintain
    _my_team(user)

    # When my agent registers an application with a bad detail
    registration = {
        "code": "billing-api",
        "name": "Billing API",
        "owner_team": "payments",
        "technical_contact": "ada",
        "criticality": "high",
    }
    refusal = _refused(user, "register_application", **(registration | arguments))

    # Then it is told which, and nothing is registered
    assert refusal == message
    assert not Application.objects.exists()


def test_an_agent_cant_do_what_its_user_cant(user: User) -> None:
    # Given a team I'm only a member of
    _my_team(user, TeamRole.MEMBER)

    # When my agent registers an application for it
    refusal = _refused(
        user,
        "register_application",
        code="billing-api",
        name="Billing API",
        owner_team="payments",
        technical_contact="ada",
        criticality="high",
    )

    # Then it is refused, as I would be
    assert refusal == "Only those who can manage the owning team can manage its applications."


def test_an_agent_changes_details_the_status_allows(user: User) -> None:
    # Given my team's approved application
    ApplicationFactory.create(code="billing-api", status=S.APPROVED, owner_team=_my_team(user))

    # When my agent changes its name and contact, then its criticality
    changed = _write(
        user, "update_application", code="billing-api", name="Billing", technical_contact="ada"
    )
    refusal = _refused(user, "update_application", code="billing-api", criticality="low")

    # Then the details change, but criticality is frozen once approved
    assert (changed["name"], changed["technical_contact"]["username"]) == (
        "Billing",
        "ada",
    )
    assert refusal == "criticality: Can't be changed while the application is approved."


@pytest.mark.parametrize(
    ("changes", "field", "value"),
    [
        ({"new_code": "billing"}, "code", "billing"),
        ({"description": "Bills."}, "description", "Bills."),
        (
            {"repository_url": "https://git.example.com/b"},
            "repository_url",
            "https://git.example.com/b",
        ),
        ({"criticality": "low"}, "criticality", "low"),
    ],
)
def test_an_agent_changes_a_draft(
    user: User, changes: dict[str, str], field: str, value: str
) -> None:
    # Given my team's draft
    ApplicationFactory.create(code="billing-api", owner_team=_my_team(user))

    # When my agent changes a detail
    changed = _write(user, "update_application", code="billing-api", **changes)

    # Then it has it
    assert changed[field] == value


def test_an_agent_submits_and_withdraws(user: User) -> None:
    # Given my team's draft
    ApplicationFactory.create(code="billing-api", owner_team=_my_team(user))

    # When my agent submits it, then withdraws it
    submitted = _write(user, "submit_application", code="billing-api")
    withdrawn = _write(user, "withdraw_application", code="billing-api")

    # Then it went to review and back
    assert (submitted["status"], withdrawn["status"]) == ("submitted", "draft")


def test_an_action_the_status_doesnt_allow_is_explained(user: User) -> None:
    # Given my team's draft
    ApplicationFactory.create(code="billing-api", owner_team=_my_team(user))

    # When my agent withdraws it
    refusal = _refused(user, "withdraw_application", code="billing-api")

    # Then it is told why it can't
    assert refusal == "Only submitted applications can be withdrawn; this one is draft."


def test_an_agent_manages_its_users_team(user: User) -> None:
    # Given a team I maintain, and grace, who isn't in it
    team = _my_team(user)
    UserFactory.create(username="grace")

    # When my agent adds grace, then makes ada a maintainer
    added = _write(user, "add_team_member", team="payments", username="grace")
    promoted = _write(
        user, "change_member_role", team="payments", username="ada", role="maintainer"
    )

    # Then both changed, recorded as mine through the tool that did it
    roles = dict(TeamMembership.objects.filter(team=team).values_list("user__username", "role"))
    tools = set(
        TeamMembershipEvent.objects.exclude(pgh_context=None).values_list(
            "pgh_context__metadata__tool", flat=True
        )
    )
    assert (added["role"], promoted["role"]) == ("member", "maintainer")
    assert (roles["grace"], roles["ada"]) == ("member", "maintainer")
    assert tools == {"add_team_member", "change_member_role"}


def test_an_agent_adds_a_maintainer(user: User) -> None:
    # Given a team I maintain, and grace, who isn't in it
    _my_team(user)
    UserFactory.create(username="grace")

    # When my agent adds grace as a maintainer
    added = _write(user, "add_team_member", team="payments", username="grace", role="maintainer")

    # Then she is one
    assert (added["user"]["username"], added["role"]) == ("grace", "maintainer")


def test_changing_someone_not_in_the_team_is_explained(user: User) -> None:
    # Given a team I maintain
    _my_team(user)

    # When my agent changes the role of someone not in it
    refusal = _refused(user, "change_member_role", team="payments", username="grace", role="member")

    # Then it is told they aren't in it
    assert refusal == "'grace' isn't in 'payments'."


def test_a_member_of_another_team_isnt_in_this_one(user: User) -> None:
    # Given a team I maintain, and grace in another team
    _my_team(user)
    TeamMembershipFactory.create(user__username="grace")

    # When my agent changes grace's role in my team
    refusal = _refused(user, "change_member_role", team="payments", username="grace", role="member")

    # Then it is told she isn't in it
    assert refusal == "'grace' isn't in 'payments'."


def test_an_invalid_role_is_explained(user: User) -> None:
    # Given a team I maintain
    _my_team(user)

    # When my agent gives ada a role that doesn't exist
    refusal = _refused(user, "change_member_role", team="payments", username="ada", role="owner")

    # Then it is told so
    assert refusal == 'role: "owner" is not a valid choice.'
