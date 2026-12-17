"""Feature: anyone signed in can see every team, and which ones they can manage."""

import pytest
from django.contrib.auth.models import Group
from django.urls import reverse
from pytest_django import DjangoAssertNumQueries
from rest_framework.test import APIClient

from teams.models import TeamRole
from tests.conftest import api_datetime
from tests.teams.factories import TeamFactory, TeamMembershipFactory
from users.models import User

pytestmark = pytest.mark.django_db


def test_teams_are_listed_with_whether_i_can_manage_each(
    auth_client: APIClient, user: User
) -> None:
    # Given a team I maintain, and one I'm only a member of
    mine = TeamMembershipFactory.create(
        user=user, role=TeamRole.MAINTAINER, team__slug="platform", team__name="Platform"
    ).team
    TeamMembershipFactory.create(user=user, role=TeamRole.MEMBER, team__slug="billing")

    # When I list teams
    response = auth_client.get(reverse("v1:teams:team-list"))

    # Then I see both, and may manage only mine
    body = response.json()
    assert response.status_code == 200
    assert [(team["slug"], team["can"]) for team in body["results"]] == [
        ("billing", {"manage": False}),
        ("platform", {"manage": True}),
    ]
    assert body["results"][1] == {
        "slug": "platform",
        "name": "Platform",
        "description": "",
        "created_at": api_datetime(mine.created_at),
        "updated_at": api_datetime(mine.updated_at),
        "can": {"manage": True},
    }


@pytest.mark.parametrize("teams", [1, 5])
def test_listing_teams_takes_the_same_queries_however_many_there_are(
    auth_client: APIClient, django_assert_num_queries: DjangoAssertNumQueries, teams: int
) -> None:
    # Given some teams, each with a maintainer
    TeamMembershipFactory.create_batch(teams, role=TeamRole.MAINTAINER)

    # When I list them
    # Then a count, my permissions (user and group), and the teams: no query per team
    with django_assert_num_queries(4):
        response = auth_client.get(reverse("v1:teams:team-list"))
    assert len(response.json()["results"]) == teams


def test_org_admin_finds_teams_nobody_can_manage(auth_client: APIClient, user: User) -> None:
    # Given an org admin (me), a team whose only maintainer was deactivated, and a healthy team
    user.groups.add(Group.objects.get(name="Org admins"))
    TeamMembershipFactory.create(
        role=TeamRole.MAINTAINER, user__is_active=False, team__slug="stranded"
    )
    TeamMembershipFactory.create(role=TeamRole.MAINTAINER, team__slug="healthy")

    # When I look for teams without an active maintainer
    response = auth_client.get(reverse("v1:teams:team-list"), {"without_active_maintainer": "true"})

    # Then I find the stranded team, which I can manage, so I can appoint someone
    assert response.status_code == 200
    assert [(team["slug"], team["can"]) for team in response.json()["results"]] == [
        ("stranded", {"manage": True})
    ]


def test_teams_can_be_searched_by_slug_or_name(auth_client: APIClient) -> None:
    # Given some teams
    TeamFactory.create(slug="platform", name="Platform engineering")
    TeamFactory.create(slug="billing", name="Payments")
    TeamFactory.create(slug="search", name="Search")

    # When I search for "pay"
    response = auth_client.get(reverse("v1:teams:team-list"), {"search": "pay"})

    # Then I find the team whose name matches
    assert [team["slug"] for team in response.json()["results"]] == ["billing"]


def test_a_team_can_be_seen_by_anyone_signed_in(auth_client: APIClient) -> None:
    # Given a team I'm not in
    team = TeamFactory.create(slug="platform", name="Platform", description="Runs it.")

    # When I look at it
    response = auth_client.get(reverse("v1:teams:team-detail", kwargs={"slug": "platform"}))

    # Then I see it, but can't manage it
    assert response.status_code == 200
    assert response.json() == {
        "slug": "platform",
        "name": "Platform",
        "description": "Runs it.",
        "created_at": api_datetime(team.created_at),
        "updated_at": api_datetime(team.updated_at),
        "can": {"manage": False},
    }


def test_unknown_team_is_not_found(auth_client: APIClient) -> None:
    # Given no team called "nope"

    # When I look for it
    response = auth_client.get(reverse("v1:teams:team-detail", kwargs={"slug": "nope"}))

    # Then it isn't found
    assert response.status_code == 404
    assert response.json() == {"detail": "No Team matches the given query."}


def test_invalid_filter_is_rejected(auth_client: APIClient) -> None:
    # Given a client that sends a filter value that isn't a boolean

    # When it lists teams with it
    response = auth_client.get(
        reverse("v1:teams:team-list"), {"without_active_maintainer": "maybe"}
    )

    # Then it is told what's wrong
    assert response.status_code == 400
    assert response.json() == {"without_active_maintainer": ["Must be a valid boolean."]}
