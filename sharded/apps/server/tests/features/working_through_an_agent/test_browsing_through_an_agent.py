"""Feature: an agent sees what its user can see, in the same shapes as the REST API."""

from typing import Any

import pytest
from django.contrib.auth.models import Group
from pytest_django import DjangoAssertNumQueries

from approvals.models import Outcome
from registry.models import ApplicationStatus
from teams.models import TeamRole
from tests.agents.client import agent_token, call_tool, error_text
from tests.approvals.factories import ApprovalDecisionFactory
from tests.registry.factories import ApplicationFactory
from tests.teams.factories import TeamFactory, TeamMembershipFactory
from users.models import User

pytestmark = pytest.mark.django_db

S = ApplicationStatus


def _read(user: User, tool: str, **arguments: object) -> dict[str, Any]:
    result = call_tool(agent_token(user, "registry:read"), tool, arguments)
    assert not result.is_error, error_text(result)
    content: dict[str, Any] = result.structured_content or {}
    return content


def _codes(page: dict[str, Any]) -> list[str]:
    results = page["results"]
    return [application["code"] for application in results]


def test_an_agent_sees_the_catalog_and_its_users_teams_drafts(user: User) -> None:
    # Given my team's draft, another team's approved application and draft
    team = TeamMembershipFactory.create(user=user, role=TeamRole.MEMBER).team
    ApplicationFactory.create(code="ours", owner_team=team)
    ApplicationFactory.create(code="theirs-approved", status=S.APPROVED)
    ApplicationFactory.create(code="theirs-draft")

    # When my agent lists applications
    page = _read(user, "list_applications")

    # Then it sees what I see, paged like the REST API
    assert (page["count"], page["page"], page["pages"]) == (2, 1, 1)
    assert _codes(page) == ["ours", "theirs-approved"]


@pytest.mark.parametrize(
    ("arguments", "codes"),
    [
        ({"status": "suspended"}, ["suspended"]),
        ({"owner_team": "payments"}, ["payments-app"]),
        ({"criticality": "high"}, ["critical"]),
        ({"search": "Ledger"}, ["books"]),
        ({"search": "boo"}, ["books"]),
    ],
)
def test_an_agent_filters_and_searches_applications(
    user: User, arguments: dict[str, str], codes: list[str]
) -> None:
    # Given a few catalog applications
    ApplicationFactory.create(code="suspended", status=S.SUSPENDED)
    ApplicationFactory.create(code="payments-app", status=S.APPROVED, owner_team__slug="payments")
    ApplicationFactory.create(code="critical", status=S.APPROVED, criticality="high")
    ApplicationFactory.create(code="books", name="Ledger", status=S.APPROVED)

    # When my agent filters
    page = _read(user, "list_applications", **arguments)

    # Then it gets the matching ones
    assert _codes(page) == codes


def test_an_agent_finds_applications_needing_a_new_contact(user: User) -> None:
    # Given my team's applications: one whose contact was deactivated, one fine
    team = TeamMembershipFactory.create(user=user, role=TeamRole.MAINTAINER).team
    ApplicationFactory.create(code="orphaned", owner_team=team, technical_contact__is_active=False)
    ApplicationFactory.create(code="fine", owner_team=team)

    # When my agent looks for those needing a contact
    page = _read(user, "list_applications", needs_contact=True)

    # Then it finds the one to fix
    assert _codes(page) == ["orphaned"]


@pytest.mark.parametrize(
    ("arguments", "message"),
    [
        ({"status": "shipped"}, 'status: "shipped" is not a valid choice.'),
        ({"page": 2}, "page: there are 1 page(s)."),
    ],
)
def test_an_agent_is_told_what_is_wrong_with_its_request(
    user: User, arguments: dict[str, object], message: str
) -> None:
    # Given a connected agent

    # When it lists applications with a bad argument
    result = call_tool(agent_token(user, "registry:read"), "list_applications", arguments)

    # Then it gets an error it can act on
    assert error_text(result) == f"Error executing tool list_applications: {message}"


def test_an_agent_reads_an_application_and_its_reviews(user: User) -> None:
    # Given my team's approved application, sent back once before
    team = TeamMembershipFactory.create(user=user, role=TeamRole.MAINTAINER).team
    application = ApplicationFactory.create(code="billing-api", status=S.APPROVED, owner_team=team)
    ApprovalDecisionFactory.create(
        application=application, outcome=Outcome.REQUEST_CHANGES, comment="Add a repository."
    )

    # When my agent reads it
    found = _read(user, "get_application", code="billing-api")

    # Then it sees what I may do, and the review history
    decisions = found["decisions"]
    assert (found["code"], found["can"]) == (
        "billing-api",
        {"edit": True, "submit": False, "withdraw": False, "decommission": True, "delete": False},
    )
    assert [(d["outcome"], d["comment"]) for d in decisions] == [
        ("request_changes", "Add a repository.")
    ]


def test_an_agent_doesnt_see_others_review_history(user: User) -> None:
    # Given another team's approved application with a decision
    ApprovalDecisionFactory.create(application__code="billing-api")

    # When my agent reads it
    found = _read(user, "get_application", code="billing-api")

    # Then it sees the application, but no decisions
    assert (found["status"], found["decisions"]) == ("approved", [])


@pytest.mark.parametrize("code", ["hidden-draft", "nope"])
def test_hidden_and_unknown_applications_dont_exist_for_an_agent(user: User, code: str) -> None:
    # Given another team's draft (and no application called "nope")
    ApplicationFactory.create(code="hidden-draft")

    # When my agent reads it
    result = call_tool(agent_token(user, "registry:read"), "get_application", {"code": code})

    # Then it doesn't exist, either way
    assert error_text(result) == f"Error executing tool get_application: No application {code!r}."


def test_an_agent_lists_and_reads_teams(user: User) -> None:
    # Given a team I maintain, with another member, and another team
    team = TeamMembershipFactory.create(
        user=user, role=TeamRole.MAINTAINER, team__slug="payments"
    ).team
    TeamMembershipFactory.create(team=team, user__username="ada", role=TeamRole.MEMBER)
    TeamFactory.create(slug="ledger", name="Books")

    # When my agent lists teams, searches by slug and by name, and reads mine
    teams = _read(user, "list_teams")["results"]
    by_slug = _read(user, "list_teams", search="ledg")["results"]
    by_name = _read(user, "list_teams", search="Book")["results"]
    payments = _read(user, "get_team", team="payments")

    # Then it sees them, whether I manage each, and my team's members
    members = payments["members"]
    assert [(t["slug"], t["can"]) for t in teams] == [
        ("ledger", {"manage": False}),
        ("payments", {"manage": True}),
    ]
    assert [t["slug"] for t in by_slug + by_name] == ["ledger", "ledger"]
    assert (payments["slug"], payments["can"]) == ("payments", {"manage": True})
    assert [(m["user"]["username"], m["role"]) for m in members] == [
        (user.username, "maintainer"),
        ("ada", "member"),
    ]


def test_an_unknown_team_doesnt_exist_for_an_agent(user: User) -> None:
    # Given no team called "nope"

    # When my agent reads it
    result = call_tool(agent_token(user, "registry:read"), "get_team", {"team": "nope"})

    # Then it is told so
    assert error_text(result) == "Error executing tool get_team: No team 'nope'."


def test_a_reviewers_agent_sees_their_queue(user: User) -> None:
    # Given I'm a reviewer, and an application waits for a decision
    user.groups.add(Group.objects.get(name="Reviewers"))
    ApplicationFactory.create(code="billing-api", status=S.SUBMITTED)

    # When my agent opens my queue
    page = _read(user, "my_review_queue")

    # Then it sees it, and the outcomes I may record
    results = page["results"]
    assert [(a["code"], a["outcomes"]) for a in results] == [
        ("billing-api", ["approve", "reject", "request_changes"])
    ]


@pytest.mark.parametrize("rows", [1, 5])
@pytest.mark.parametrize(
    ("tool", "status"), [("list_applications", S.APPROVED), ("my_review_queue", S.SUBMITTED)]
)
def test_lists_take_the_same_queries_however_long_they_are(
    user: User,
    django_assert_num_queries: DjangoAssertNumQueries,
    tool: str,
    status: ApplicationStatus,
    rows: int,
) -> None:
    # Given I'm a reviewer, and some applications
    user.groups.add(Group.objects.get(name="Reviewers"))
    ApplicationFactory.create_batch(rows, status=status)
    token = agent_token(user, "registry:read")

    # When my agent lists them
    # Then the same few queries (the token, its user and client, my permissions,
    # a count, the applications with their team and contact): none per application
    with django_assert_num_queries(7):
        result = call_tool(token, tool)
    assert len((result.structured_content or {})["results"]) == rows


@pytest.mark.parametrize("rows", [1, 5])
def test_reading_a_team_takes_the_same_queries_however_big_it_is(
    user: User, django_assert_num_queries: DjangoAssertNumQueries, rows: int
) -> None:
    # Given a team with some members
    TeamMembershipFactory.create_batch(rows, team=TeamFactory.create(slug="payments"))
    token = agent_token(user, "registry:read")

    # When my agent reads it
    # Then the same few queries: none per member
    with django_assert_num_queries(7):
        result = call_tool(token, "get_team", {"team": "payments"})
    assert len((result.structured_content or {})["members"]) == rows


@pytest.mark.parametrize("rows", [1, 5])
def test_reading_an_application_takes_the_same_queries_however_long_its_history(
    user: User, django_assert_num_queries: DjangoAssertNumQueries, rows: int
) -> None:
    # Given I'm a reviewer, and an application with some decisions
    user.groups.add(Group.objects.get(name="Reviewers"))
    application = ApplicationFactory.create(code="billing-api", status=S.APPROVED)
    ApprovalDecisionFactory.create_batch(rows, application=application)
    token = agent_token(user, "registry:read")

    # When my agent reads it
    # Then the same few queries: none per decision
    with django_assert_num_queries(7):
        result = call_tool(token, "get_application", {"code": "billing-api"})
    assert len((result.structured_content or {})["decisions"]) == rows


def test_only_reviewers_agents_have_a_queue(user: User) -> None:
    # Given I'm not a reviewer

    # When my agent opens my queue
    result = call_tool(agent_token(user, "registry:read"), "my_review_queue")

    # Then it is told why not
    assert error_text(result) == (
        "Error executing tool my_review_queue: Only reviewers have a review queue."
    )
