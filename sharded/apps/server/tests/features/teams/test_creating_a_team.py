"""Feature: anyone signed in can create a team, and becomes its maintainer."""

import pytest
from django.urls import reverse
from rest_framework.test import APIClient

from teams.models import Team, TeamMembership, TeamRole
from tests.conftest import api_datetime
from tests.teams.factories import TeamFactory
from users.models import User

pytestmark = pytest.mark.django_db


def test_creating_a_team_makes_me_its_maintainer(auth_client: APIClient, user: User) -> None:
    # Given a signed-in user (auth_client)

    # When I create a team
    response = auth_client.post(
        reverse("v1:teams:team-list"),
        {"slug": "platform", "name": "Platform", "description": "Runs it."},
    )

    # Then it exists, I can manage it, and I'm its maintainer
    team = Team.objects.get(slug="platform")
    assert response.status_code == 201
    assert response.json() == {
        "slug": "platform",
        "name": "Platform",
        "description": "Runs it.",
        "created_at": api_datetime(team.created_at),
        "updated_at": api_datetime(team.updated_at),
        "can": {"manage": True},
    }
    assert list(TeamMembership.objects.filter(team=team).values_list("user", "role")) == [
        (user.pk, TeamRole.MAINTAINER)
    ]


def test_description_is_optional(auth_client: APIClient) -> None:
    # Given a signed-in user

    # When I create a team with only a slug and a name
    response = auth_client.post(
        reverse("v1:teams:team-list"), {"slug": "platform", "name": "Platform"}
    )

    # Then it has no description
    assert response.status_code == 201
    assert response.json()["description"] == ""


def test_a_taken_slug_is_a_conflict(auth_client: APIClient) -> None:
    # Given a team called "platform"
    TeamFactory.create(slug="platform")

    # When I create another with the same slug
    response = auth_client.post(
        reverse("v1:teams:team-list"), {"slug": "platform", "name": "Platform"}
    )

    # Then it is refused as a conflict on the slug
    assert response.status_code == 409
    assert response.json() == {"slug": ["A team with this slug already exists."]}


@pytest.mark.parametrize(
    ("data", "errors"),
    [
        (
            {"slug": "Platform Team", "name": "Platform"},
            {
                "slug": [
                    "Use lowercase letters, digits and hyphens, "
                    "starting and ending with a letter or digit."
                ]
            },
        ),
        ({"slug": "platform", "name": ""}, {"name": ["This field may not be blank."]}),
        ({"name": "Platform"}, {"slug": ["This field is required."]}),
    ],
)
def test_invalid_team_is_rejected_by_field(
    auth_client: APIClient, data: dict[str, str], errors: dict[str, list[str]]
) -> None:
    # Given a signed-in user

    # When I create a team with invalid details
    response = auth_client.post(reverse("v1:teams:team-list"), data)

    # Then I'm told which field is wrong, and nothing is created
    assert response.status_code == 400
    assert response.json() == errors
    assert Team.objects.count() == 0
