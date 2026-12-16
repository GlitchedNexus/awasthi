"""Feature: a team's managers submit, withdraw and decommission its applications.

Reviewers' decisions (approve, reject...) are a separate feature.
"""

import pytest
from django.urls import reverse
from rest_framework.test import APIClient

from registry.models import Application, ApplicationStatus
from teams.models import Team, TeamRole
from tests.registry.factories import ApplicationFactory
from tests.teams.factories import TeamMembershipFactory
from users.models import User

pytestmark = pytest.mark.django_db

S = ApplicationStatus


def _action(name: str, code: str = "billing-api") -> str:
    return reverse(f"v1:registry:application-{name}", kwargs={"code": code})


def _my_team(user: User, role: TeamRole = TeamRole.MAINTAINER) -> Team:
    return TeamMembershipFactory.create(user=user, role=role).team


@pytest.mark.parametrize(
    ("action", "before", "after", "can"),
    [
        (
            "submit",
            S.DRAFT,
            "submitted",
            {"edit": False, "submit": False, "withdraw": True, "decommission": False},
        ),
        (
            "submit",
            S.CHANGES_REQUESTED,
            "submitted",
            {"edit": False, "submit": False, "withdraw": True, "decommission": False},
        ),
        (
            "withdraw",
            S.SUBMITTED,
            "draft",
            {"edit": True, "submit": True, "withdraw": False, "decommission": False},
        ),
        (
            "decommission",
            S.APPROVED,
            "decommissioned",
            {"edit": False, "submit": False, "withdraw": False, "decommission": False},
        ),
        (
            "decommission",
            S.SUSPENDED,
            "decommissioned",
            {"edit": False, "submit": False, "withdraw": False, "decommission": False},
        ),
    ],
)
def test_maintainer_moves_their_application_along(
    auth_client: APIClient,
    user: User,
    action: str,
    before: ApplicationStatus,
    after: str,
    can: dict[str, bool],
) -> None:
    # Given an application of my team
    ApplicationFactory.create(code="billing-api", status=before, owner_team=_my_team(user))

    # When I take the action
    response = auth_client.post(_action(action))

    # Then it has its new status, and the response says what I may do next
    body = response.json()
    assert response.status_code == 200
    assert body["status"] == after
    assert {key: body["can"][key] for key in can} == can


@pytest.mark.parametrize(
    ("action", "status", "detail"),
    [
        ("submit", S.SUBMITTED, "Can't move an application from submitted to submitted."),
        ("submit", S.APPROVED, "Can't move an application from approved to submitted."),
        (
            "withdraw",
            S.DRAFT,
            "Only submitted applications can be withdrawn; this one is draft.",
        ),
        ("decommission", S.DRAFT, "Can't move an application from draft to decommissioned."),
    ],
)
def test_an_action_its_status_doesnt_allow_is_a_conflict(
    auth_client: APIClient, user: User, action: str, status: ApplicationStatus, detail: str
) -> None:
    # Given an application of my team, in a status the action doesn't apply to
    ApplicationFactory.create(code="billing-api", status=status, owner_team=_my_team(user))

    # When I take the action
    response = auth_client.post(_action(action))

    # Then it is a conflict, and the status is unchanged
    assert response.status_code == 409
    assert response.json() == {"detail": detail}
    assert Application.objects.get(code="billing-api").status == status


def test_submitting_needs_an_active_technical_contact(auth_client: APIClient, user: User) -> None:
    # Given a draft of my team whose contact was deactivated
    ApplicationFactory.create(
        code="billing-api", owner_team=_my_team(user), technical_contact__is_active=False
    )

    # When I submit it
    response = auth_client.post(_action("submit"))

    # Then I'm asked for a contact first
    assert response.status_code == 400
    assert response.json() == {
        "technical_contact": ["The technical contact must be an active member of the owning team."]
    }


@pytest.mark.parametrize(
    ("action", "status"),
    [("submit", S.DRAFT), ("withdraw", S.SUBMITTED), ("decommission", S.APPROVED)],
)
def test_members_cannot_move_their_teams_applications(
    auth_client: APIClient, user: User, action: str, status: ApplicationStatus
) -> None:
    # Given an application of a team I'm only a member of
    ApplicationFactory.create(
        code="billing-api", status=status, owner_team=_my_team(user, TeamRole.MEMBER)
    )

    # When I take the action
    response = auth_client.post(_action(action))

    # Then I'm not allowed
    assert response.status_code == 403
    assert Application.objects.get(code="billing-api").status == status


def test_acting_on_someone_elses_draft_is_not_found(auth_client: APIClient) -> None:
    # Given another team's draft, which I can't see
    ApplicationFactory.create(code="billing-api")

    # When I try to submit it
    response = auth_client.post(_action("submit"))

    # Then it isn't found
    assert response.status_code == 404
