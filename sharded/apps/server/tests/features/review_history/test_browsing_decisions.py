"""Feature: the owning team, reviewers and org admins read an application's review history.

To anyone else the decisions don't exist, even on an application in the catalog.
"""

import pytest
from django.contrib.auth.models import Group
from django.urls import reverse
from pytest_django import DjangoAssertNumQueries
from rest_framework.test import APIClient

from approvals.models import ApprovalDecision, Outcome
from registry.models import ApplicationStatus
from teams.models import Team, TeamRole
from tests.approvals.factories import ApprovalDecisionFactory
from tests.registry.factories import ApplicationFactory
from tests.teams.factories import TeamMembershipFactory
from users.models import User

pytestmark = pytest.mark.django_db

LIST = "v1:approvals:decision-list"


def _detail(decision: ApprovalDecision) -> str:
    return reverse("v1:approvals:decision-detail", kwargs={"pk": decision.pk})


def _history(team: Team | None = None) -> list[ApprovalDecision]:
    """billing-api was sent back once, then approved."""
    application = ApplicationFactory.create(
        code="billing-api",
        status=ApplicationStatus.APPROVED,
        **({"owner_team": team} if team else {}),
    )
    return [
        ApprovalDecisionFactory.create(
            application=application, outcome=Outcome.REQUEST_CHANGES, comment="Add a repository."
        ),
        ApprovalDecisionFactory.create(application=application, outcome=Outcome.APPROVE),
    ]


def _outcomes(client: APIClient, **params: str) -> list[tuple[str, str]]:
    results = client.get(reverse(LIST), params).json()["results"]
    return [(decision["application"], decision["outcome"]) for decision in results]


def test_team_members_read_their_applications_history(auth_client: APIClient, user: User) -> None:
    # Given an application of my team (I'm a member) with two decisions
    team = TeamMembershipFactory.create(user=user, role=TeamRole.MEMBER).team
    sent_back, _ = _history(team)

    # When I read its decisions
    outcomes = _outcomes(auth_client, application="billing-api")
    response = auth_client.get(_detail(sent_back))

    # Then I see them oldest first, with the reviewers' comments
    assert outcomes == [("billing-api", "request_changes"), ("billing-api", "approve")]
    assert (response.status_code, response.json()["comment"]) == (200, "Add a repository.")


@pytest.mark.parametrize("group", ["Reviewers", "Org admins"])
def test_reviewers_and_org_admins_read_every_history(
    auth_client: APIClient, user: User, group: str
) -> None:
    # Given I'm a reviewer or org admin, and another team's application with decisions
    user.groups.add(Group.objects.get(name=group))
    _history()

    # When I list decisions
    outcomes = _outcomes(auth_client)

    # Then I see them
    assert outcomes == [("billing-api", "request_changes"), ("billing-api", "approve")]


def test_others_do_not_see_the_history_of_a_catalog_application(auth_client: APIClient) -> None:
    # Given another team's approved application, which I can see, with decisions
    sent_back, _ = _history()

    # When I look for its decisions
    outcomes = _outcomes(auth_client, application="billing-api")
    response = auth_client.get(_detail(sent_back))

    # Then there are none, as far as I can tell
    assert outcomes == []
    assert response.status_code == 404
    assert response.json() == {"detail": "No ApprovalDecision matches the given query."}


@pytest.mark.parametrize(
    ("params", "outcomes"),
    [
        (
            {"application": "billing-api"},
            [("billing-api", "request_changes"), ("billing-api", "approve")],
        ),
        ({"outcome": "reject"}, [("ledger", "reject")]),
    ],
)
def test_decisions_can_be_filtered(
    auth_client: APIClient,
    user: User,
    params: dict[str, str],
    outcomes: list[tuple[str, str]],
) -> None:
    # Given I'm a reviewer, and the history of two applications
    user.groups.add(Group.objects.get(name="Reviewers"))
    _history()
    ApprovalDecisionFactory.create(
        application__code="ledger",
        application__status=ApplicationStatus.REJECTED,
        outcome=Outcome.REJECT,
        comment="Duplicate.",
    )

    # When I filter
    found = _outcomes(auth_client, **params)

    # Then I get the matching decisions
    assert found == outcomes


def test_invalid_filter_is_rejected(auth_client: APIClient) -> None:
    # Given a client sending an unknown outcome

    # When it filters by it
    response = auth_client.get(reverse(LIST), {"outcome": "maybe"})

    # Then it is told what's wrong
    assert response.status_code == 400
    assert response.json() == {"outcome": ['"maybe" is not a valid choice.']}


@pytest.mark.parametrize("decisions", [1, 5])
def test_listing_takes_the_same_queries_however_many_there_are(
    auth_client: APIClient,
    user: User,
    django_assert_num_queries: DjangoAssertNumQueries,
    decisions: int,
) -> None:
    # Given I'm a reviewer, and some decisions
    user.groups.add(Group.objects.get(name="Reviewers"))
    ApprovalDecisionFactory.create_batch(decisions)

    # When I list them
    # Then my permissions (direct and through groups), a count, and the
    # decisions with their application and reviewer: none per decision
    with django_assert_num_queries(4):
        response = auth_client.get(reverse(LIST))
    assert len(response.json()["results"]) == decisions
