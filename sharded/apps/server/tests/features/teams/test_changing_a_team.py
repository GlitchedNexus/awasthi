"""Feature: a team's maintainers (and org admins) can change its name and description."""

import pytest
from django.contrib.auth.models import Group
from django.urls import reverse
from rest_framework.test import APIClient

from teams.models import Team, TeamRole
from tests.teams.factories import TeamFactory, TeamMembershipFactory
from users.models import User

pytestmark = pytest.mark.django_db


def _team_url(slug: str = "platform") -> str:
    return reverse("v1:teams:team-detail", kwargs={"slug": slug})


def test_maintainer_renames_their_team(auth_client: APIClient, user: User) -> None:
    # Given a team I maintain
    TeamMembershipFactory.create(
        user=user, role=TeamRole.MAINTAINER, team__slug="platform", team__name="Platform"
    )

    # When I rename it and describe it
    response = auth_client.patch(
        _team_url(), {"name": "Platform engineering", "description": "Runs it."}
    )

    # Then it has its new name and description
    body = response.json()
    assert response.status_code == 200
    assert (body["slug"], body["name"], body["description"], body["can"]) == (
        "platform",
        "Platform engineering",
        "Runs it.",
        {"manage": True},
    )


def test_org_admin_can_change_any_team(auth_client: APIClient, user: User) -> None:
    # Given an org admin (me), and a team I'm not in
    user.groups.add(Group.objects.get(name="Org admins"))
    TeamFactory.create(slug="platform", name="Platform")

    # When I rename it
    response = auth_client.patch(_team_url(), {"name": "Platform engineering"})

    # Then it is renamed
    assert response.status_code == 200
    assert response.json()["name"] == "Platform engineering"


def test_member_cannot_change_their_team(auth_client: APIClient, user: User) -> None:
    # Given a team I'm only a member of
    TeamMembershipFactory.create(
        user=user, role=TeamRole.MEMBER, team__slug="platform", team__name="Platform"
    )

    # When I try to rename it
    response = auth_client.patch(_team_url(), {"name": "Mine now"})

    # Then I'm not allowed, and it keeps its name
    assert response.status_code == 403
    assert response.json() == {"detail": "Only the team's maintainers can change it."}
    assert Team.objects.get(slug="platform").name == "Platform"


def test_slug_is_not_changed(auth_client: APIClient, user: User) -> None:
    # Given a team I maintain (its slug may already be a label value elsewhere)
    TeamMembershipFactory.create(user=user, role=TeamRole.MAINTAINER, team__slug="platform")

    # When I send a new slug
    response = auth_client.patch(_team_url(), {"slug": "renamed"})

    # Then the slug stays as it was
    assert response.status_code == 200
    assert response.json()["slug"] == "platform"


def test_empty_name_is_rejected(auth_client: APIClient, user: User) -> None:
    # Given a team I maintain
    TeamMembershipFactory.create(user=user, role=TeamRole.MAINTAINER, team__slug="platform")

    # When I blank its name
    response = auth_client.patch(_team_url(), {"name": ""})

    # Then I'm told the name can't be blank
    assert response.status_code == 400
    assert response.json() == {"name": ["This field may not be blank."]}


def test_changing_an_unknown_team_is_not_found(auth_client: APIClient) -> None:
    # Given no team called "nope"

    # When I try to change it
    response = auth_client.patch(_team_url("nope"), {"name": "Nope"})

    # Then it isn't found
    assert response.status_code == 404
