"""Feature: a team's managers change and delete its applications, as their status allows."""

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


def _detail(code: str = "billing-api") -> str:
    return reverse("v1:registry:application-detail", kwargs={"code": code})


def _my_team(user: User, role: TeamRole = TeamRole.MAINTAINER) -> Team:
    return TeamMembershipFactory.create(user=user, role=role).team


def test_maintainer_renames_a_draft_and_changes_its_code(
    auth_client: APIClient, user: User
) -> None:
    # Given a draft of my team
    ApplicationFactory.create(code="billing", name="Billing", owner_team=_my_team(user))

    # When I change its name and code
    response = auth_client.patch(_detail("billing"), {"name": "Billing API", "code": "billing-api"})

    # Then it has them
    body = response.json()
    assert response.status_code == 200
    assert (body["code"], body["name"], body["can"]["edit"]) == ("billing-api", "Billing API", True)


def test_maintainer_describes_an_approved_application(auth_client: APIClient, user: User) -> None:
    # Given an approved application of my team
    ApplicationFactory.create(code="billing-api", status=S.APPROVED, owner_team=_my_team(user))

    # When I change its description and repository
    response = auth_client.patch(
        _detail(),
        {"description": "Bills customers.", "repository_url": "https://git.example.com/billing"},
    )

    # Then it has them
    body = response.json()
    assert response.status_code == 200
    assert (body["description"], body["repository_url"]) == (
        "Bills customers.",
        "https://git.example.com/billing",
    )


def test_maintainer_names_a_new_contact(auth_client: APIClient, user: User) -> None:
    # Given an approved application of my team, and ada in my team
    team = _my_team(user)
    ApplicationFactory.create(code="billing-api", status=S.APPROVED, owner_team=team)
    TeamMembershipFactory.create(team=team, user__username="ada")

    # When I make ada its technical contact
    response = auth_client.patch(_detail(), {"technical_contact": "ada"})

    # Then she is
    assert response.status_code == 200
    assert response.json()["technical_contact"]["username"] == "ada"


@pytest.mark.parametrize(
    ("status", "change", "field", "label"),
    [
        (S.APPROVED, {"criticality": "low"}, "criticality", "approved"),
        (S.APPROVED, {"code": "new-code"}, "code", "approved"),
        (S.SUBMITTED, {"name": "Renamed"}, "name", "submitted"),
    ],
)
def test_fields_the_status_freezes_cannot_change(
    auth_client: APIClient,
    user: User,
    status: ApplicationStatus,
    change: dict[str, str],
    field: str,
    label: str,
) -> None:
    # Given an application of my team in a status that freezes the field
    ApplicationFactory.create(code="billing-api", status=status, owner_team=_my_team(user))

    # When I change it
    response = auth_client.patch(_detail(), change)

    # Then it is a conflict with the status, on that field
    assert response.status_code == 409
    assert response.json() == {field: [f"Can't be changed while the application is {label}."]}


def test_member_cannot_change_their_teams_application(auth_client: APIClient, user: User) -> None:
    # Given a draft of a team I'm only a member of
    ApplicationFactory.create(
        code="billing-api", name="Billing", owner_team=_my_team(user, TeamRole.MEMBER)
    )

    # When I rename it
    response = auth_client.patch(_detail(), {"name": "Mine"})

    # Then I'm not allowed
    assert response.status_code == 403
    assert Application.objects.get(code="billing-api").name == "Billing"


def test_changing_someone_elses_draft_is_not_found(auth_client: APIClient) -> None:
    # Given another team's draft, which I can't see
    ApplicationFactory.create(code="billing-api")

    # When I try to change it
    response = auth_client.patch(_detail(), {"name": "Mine"})

    # Then it isn't found
    assert response.status_code == 404


def test_maintainer_deletes_a_draft(auth_client: APIClient, user: User) -> None:
    # Given a draft of my team
    ApplicationFactory.create(code="billing-api", owner_team=_my_team(user))

    # When I delete it
    response = auth_client.delete(_detail())

    # Then it is gone, and its code is free again
    assert response.status_code == 204
    assert not Application.objects.filter(code="billing-api").exists()


def test_submitted_applications_cannot_be_deleted(auth_client: APIClient, user: User) -> None:
    # Given a submitted application of my team
    ApplicationFactory.create(code="billing-api", status=S.SUBMITTED, owner_team=_my_team(user))

    # When I delete it
    response = auth_client.delete(_detail())

    # Then it is refused, and kept
    assert response.status_code == 409
    assert response.json() == {"detail": "Only draft applications can be deleted."}
    assert Application.objects.filter(code="billing-api").exists()


def test_member_cannot_delete_their_teams_draft(auth_client: APIClient, user: User) -> None:
    # Given a draft of a team I'm only a member of
    ApplicationFactory.create(code="billing-api", owner_team=_my_team(user, TeamRole.MEMBER))

    # When I delete it
    response = auth_client.delete(_detail())

    # Then I'm not allowed
    assert response.status_code == 403
    assert Application.objects.filter(code="billing-api").exists()
