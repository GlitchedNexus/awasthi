"""Tests for teams/admin.py."""

import pytest
from django.test import Client
from django.urls import reverse

from teams.models import TeamRole
from tests.teams.factories import TeamFactory, TeamMembershipFactory

pytestmark = pytest.mark.django_db


def _listed_slugs(admin_client: Client, query: dict[str, str]) -> list[str]:
    response = admin_client.get(reverse("admin:teams_team_changelist"), query)
    return [team.slug for team in response.context["cl"].result_list]


@pytest.fixture
def teams() -> None:
    TeamMembershipFactory.create(team__slug="managed", role=TeamRole.MAINTAINER)
    TeamMembershipFactory.create(
        team__slug="stranded", role=TeamRole.MAINTAINER, user__is_active=False
    )


@pytest.mark.usefixtures("teams")
def test_filter_lists_teams_needing_a_maintainer(admin_client: Client) -> None:
    assert _listed_slugs(admin_client, {"active_maintainer": "none"}) == ["stranded"]


@pytest.mark.usefixtures("teams")
def test_without_the_filter_every_team_is_listed(admin_client: Client) -> None:
    assert _listed_slugs(admin_client, {}) == ["managed", "stranded"]


def test_filter_offers_one_choice(admin_client: Client) -> None:
    TeamFactory.create()

    response = admin_client.get(reverse("admin:teams_team_changelist"))

    (active_maintainer,) = response.context["cl"].filter_specs
    assert active_maintainer.lookup_choices == [("none", "None: needs a maintainer")]
