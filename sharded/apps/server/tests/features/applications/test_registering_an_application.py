"""Feature: a team's managers register applications for it, as drafts."""

import pytest
from django.urls import reverse
from rest_framework.test import APIClient

from registry.models import Application, ApplicationStatus
from teams.models import Team, TeamRole
from tests.registry.factories import ApplicationFactory
from tests.teams.factories import TeamMembershipFactory
from tests.users.factories import UserFactory
from users.models import User

pytestmark = pytest.mark.django_db

LIST = "v1:registry:application-list"


def _my_team(user: User, role: TeamRole = TeamRole.MAINTAINER) -> Team:
    """A team called "payments" with ``user`` in it, and ada as an active member."""
    team = TeamMembershipFactory.create(user=user, role=role, team__slug="payments").team
    TeamMembershipFactory.create(team=team, user__username="ada")
    return team


def _registration(**changes: str) -> dict[str, str]:
    return {
        "code": "billing-api",
        "name": "Billing API",
        "owner_team": "payments",
        "technical_contact": "ada",
        "criticality": "high",
        **changes,
    }


def test_maintainer_registers_a_draft(auth_client: APIClient, user: User) -> None:
    # Given a team I maintain, with ada in it
    _my_team(user)

    # When I register an application for it, with ada as its contact
    response = auth_client.post(
        reverse(LIST),
        _registration(
            description="Bills customers.", repository_url="https://git.example.com/billing"
        ),
    )

    # Then it is a draft of my team, which I may go on editing
    body = response.json()
    assert response.status_code == 201
    assert {key: body[key] for key in ["code", "owner_team", "status", "description"]} == {
        "code": "billing-api",
        "owner_team": "payments",
        "status": "draft",
        "description": "Bills customers.",
    }
    assert (body["technical_contact"]["username"], body["repository_url"]) == (
        "ada",
        "https://git.example.com/billing",
    )
    assert (body["can"]["submit"], body["can"]["delete"]) == (True, True)


def test_description_and_repository_are_optional(auth_client: APIClient, user: User) -> None:
    # Given a team I maintain
    _my_team(user)

    # When I register an application without a description or repository
    response = auth_client.post(reverse(LIST), _registration())

    # Then both are empty
    body = response.json()
    assert response.status_code == 201
    assert (body["description"], body["repository_url"]) == ("", "")


def test_member_cannot_register_for_their_team(auth_client: APIClient, user: User) -> None:
    # Given a team I'm only a member of
    _my_team(user, role=TeamRole.MEMBER)

    # When I register an application for it
    response = auth_client.post(reverse(LIST), _registration())

    # Then I'm not allowed, and nothing is registered
    assert response.status_code == 403
    assert response.json() == {
        "detail": "Only those who can manage the owning team can manage its applications."
    }
    assert Application.objects.count() == 0


def test_a_taken_code_is_a_conflict(auth_client: APIClient, user: User) -> None:
    # Given a team I maintain, and an application (of any team) called billing-api
    _my_team(user)
    ApplicationFactory.create(code="billing-api")

    # When I register another with that code
    response = auth_client.post(reverse(LIST), _registration())

    # Then it is a conflict on the code
    assert response.status_code == 409
    assert response.json() == {"code": ["An application with this code already exists."]}


def test_contact_must_be_an_active_member_of_the_team(auth_client: APIClient, user: User) -> None:
    # Given a team I maintain, and someone outside it
    _my_team(user)
    UserFactory.create(username="outsider")

    # When I make them the technical contact
    response = auth_client.post(reverse(LIST), _registration(technical_contact="outsider"))

    # Then I'm told the contact must be in the team
    assert response.status_code == 400
    assert response.json() == {
        "technical_contact": ["The technical contact must be an active member of the owning team."]
    }


@pytest.mark.parametrize(
    ("changes", "errors"),
    [
        ({"code": "kube-system"}, {"code": ["This code is reserved by Kubernetes."]}),
        (
            {"code": "Billing API"},
            {
                "code": [
                    "Use lowercase letters, digits and hyphens, "
                    "starting and ending with a letter or digit."
                ]
            },
        ),
        ({"owner_team": "nope"}, {"owner_team": ["Object with slug=nope does not exist."]}),
        ({"criticality": "extreme"}, {"criticality": ['"extreme" is not a valid choice.']}),
        ({"repository_url": "not a url"}, {"repository_url": ["Enter a valid URL."]}),
    ],
)
def test_invalid_registration_is_rejected_by_field(
    auth_client: APIClient, user: User, changes: dict[str, str], errors: dict[str, list[str]]
) -> None:
    # Given a team I maintain
    _my_team(user)

    # When I register an application with an invalid detail
    response = auth_client.post(reverse(LIST), _registration(**changes))

    # Then I'm told which field is wrong
    assert response.status_code == 400
    assert response.json() == errors
    assert Application.objects.count() == 0


def test_new_applications_are_drafts_even_if_asked_otherwise(
    auth_client: APIClient, user: User
) -> None:
    # Given a team I maintain
    _my_team(user)

    # When I try to register an application as already approved
    response = auth_client.post(reverse(LIST), _registration(status="approved"))

    # Then it is a draft all the same: only reviewers approve
    assert response.status_code == 201
    assert Application.objects.get(code="billing-api").status == ApplicationStatus.DRAFT
