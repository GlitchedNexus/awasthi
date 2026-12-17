"""Feature: reviewers decide on applications, which moves them along their lifecycle."""

import pytest
from django.contrib.auth.models import Group
from django.urls import reverse
from rest_framework.test import APIClient

from approvals.models import ApprovalDecision
from registry.models import Application, ApplicationStatus
from teams.models import TeamRole
from tests.conftest import api_datetime
from tests.registry.factories import ApplicationFactory
from tests.teams.factories import TeamMembershipFactory
from users.models import User

pytestmark = pytest.mark.django_db

S = ApplicationStatus
DECISIONS = "v1:approvals:decision-list"


def _be_a_reviewer(user: User) -> None:
    user.groups.add(Group.objects.get(name="Reviewers"))


def _status() -> str:
    return Application.objects.get(code="billing-api").status


@pytest.mark.parametrize(
    ("before", "outcome", "comment", "after"),
    [
        (S.SUBMITTED, "approve", "", "approved"),
        (S.SUBMITTED, "reject", "Not needed: use ledger-api.", "rejected"),
        (S.SUBMITTED, "request_changes", "Add a repository.", "changes_requested"),
        (S.APPROVED, "suspend", "Leaking data.", "suspended"),
        (S.SUSPENDED, "reinstate", "", "approved"),
        (S.REJECTED, "reopen", "Worth another look.", "draft"),
    ],
)
def test_reviewer_decides_and_the_application_moves_on(
    auth_client: APIClient,
    user: User,
    before: ApplicationStatus,
    outcome: str,
    comment: str,
    after: str,
) -> None:
    # Given I'm a reviewer, and an application of a team I'm not in
    _be_a_reviewer(user)
    ApplicationFactory.create(code="billing-api", status=before)

    # When I record a decision on it
    response = auth_client.post(
        reverse(DECISIONS),
        {"application": "billing-api", "outcome": outcome, "comment": comment},
    )

    # Then it is recorded as mine, and the application has its new status
    decision = ApprovalDecision.objects.get()
    assert response.status_code == 201
    assert response.json() == {
        "id": decision.pk,
        "application": "billing-api",
        "outcome": outcome,
        "comment": comment,
        "decided_by": {
            "id": user.pk,
            "username": user.username,
            "first_name": "",
            "last_name": "",
            "is_active": True,
        },
        "created_at": api_datetime(decision.created_at),
    }
    assert _status() == after


def test_approving_needs_no_comment(auth_client: APIClient, user: User) -> None:
    # Given I'm a reviewer, and a submitted application
    _be_a_reviewer(user)
    ApplicationFactory.create(code="billing-api", status=S.SUBMITTED)

    # When I approve it without a comment
    response = auth_client.post(
        reverse(DECISIONS), {"application": "billing-api", "outcome": "approve"}
    )

    # Then it is approved, with an empty comment
    assert response.status_code == 201
    assert response.json()["comment"] == ""
    assert _status() == "approved"


def test_only_reviewers_decide(auth_client: APIClient, user: User) -> None:
    # Given a submitted application of my team (I maintain it, but don't review)
    team = TeamMembershipFactory.create(user=user, role=TeamRole.MAINTAINER).team
    ApplicationFactory.create(code="billing-api", status=S.SUBMITTED, owner_team=team)

    # When I approve it
    response = auth_client.post(
        reverse(DECISIONS), {"application": "billing-api", "outcome": "approve"}
    )

    # Then I'm not allowed, and it is still waiting
    assert response.status_code == 403
    assert response.json() == {"detail": "Only reviewers can decide on applications."}
    assert _status() == "submitted"


def test_reviewers_cannot_decide_on_their_own_teams_applications(
    auth_client: APIClient, user: User
) -> None:
    # Given I'm a reviewer, and a submitted application of a team I'm in
    _be_a_reviewer(user)
    team = TeamMembershipFactory.create(user=user, role=TeamRole.MEMBER).team
    ApplicationFactory.create(code="billing-api", status=S.SUBMITTED, owner_team=team)

    # When I approve it
    response = auth_client.post(
        reverse(DECISIONS), {"application": "billing-api", "outcome": "approve"}
    )

    # Then I'm not allowed
    assert response.status_code == 403
    assert response.json() == {"detail": "You can't review applications of a team you belong to."}
    assert _status() == "submitted"


def test_rejecting_needs_a_comment(auth_client: APIClient, user: User) -> None:
    # Given I'm a reviewer, and a submitted application
    _be_a_reviewer(user)
    ApplicationFactory.create(code="billing-api", status=S.SUBMITTED)

    # When I reject it without saying why
    response = auth_client.post(
        reverse(DECISIONS), {"application": "billing-api", "outcome": "reject", "comment": " "}
    )

    # Then I'm asked to explain
    assert response.status_code == 400
    assert response.json() == {"comment": ["Explain this decision in a comment."]}
    assert _status() == "submitted"


def test_an_outcome_the_status_does_not_allow_is_a_conflict(
    auth_client: APIClient, user: User
) -> None:
    # Given I'm a reviewer, and a draft
    _be_a_reviewer(user)
    ApplicationFactory.create(code="billing-api")

    # When I approve it
    response = auth_client.post(
        reverse(DECISIONS), {"application": "billing-api", "outcome": "approve"}
    )

    # Then it is a conflict: it hasn't been submitted
    assert response.status_code == 409
    assert response.json() == {
        "detail": "Approve applies to submitted applications; this one is draft."
    }


def test_approving_needs_an_active_technical_contact(auth_client: APIClient, user: User) -> None:
    # Given I'm a reviewer, and a submitted application whose contact was deactivated
    _be_a_reviewer(user)
    ApplicationFactory.create(
        code="billing-api", status=S.SUBMITTED, technical_contact__is_active=False
    )

    # When I approve it
    response = auth_client.post(
        reverse(DECISIONS), {"application": "billing-api", "outcome": "approve"}
    )

    # Then the team must name a contact first
    assert response.status_code == 409
    assert response.json() == {
        "detail": "The application needs an active technical contact from its team first."
    }


@pytest.mark.parametrize(
    ("body", "errors"),
    [
        (
            {"application": "nope", "outcome": "approve"},
            {"application": ["Object with code=nope does not exist."]},
        ),
        (
            {"application": "billing-api", "outcome": "maybe"},
            {"outcome": ['"maybe" is not a valid choice.']},
        ),
        ({"outcome": "approve"}, {"application": ["This field is required."]}),
    ],
)
def test_invalid_decision_is_rejected_by_field(
    auth_client: APIClient, user: User, body: dict[str, str], errors: dict[str, list[str]]
) -> None:
    # Given I'm a reviewer, and a submitted application
    _be_a_reviewer(user)
    ApplicationFactory.create(code="billing-api", status=S.SUBMITTED)

    # When I send an invalid decision
    response = auth_client.post(reverse(DECISIONS), body)

    # Then I'm told which field is wrong
    assert response.status_code == 400
    assert response.json() == errors


def test_a_hidden_application_is_as_unknown_as_a_missing_one(auth_client: APIClient) -> None:
    # Given another team's submitted application, which I (not a reviewer) can't see
    ApplicationFactory.create(code="billing-api", status=S.SUBMITTED)

    # When I try to decide on it
    response = auth_client.post(
        reverse(DECISIONS), {"application": "billing-api", "outcome": "approve"}
    )

    # Then it doesn't exist, as far as I can tell
    assert response.status_code == 400
    assert response.json() == {"application": ["Object with code=billing-api does not exist."]}
