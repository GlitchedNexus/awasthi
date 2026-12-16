"""Tests for teams/services/team.py."""

import pytest
from django.core.exceptions import PermissionDenied

from core.exceptions import ConflictError
from teams.models import Team, TeamRole
from teams.services import create_team, update_team
from tests.teams.factories import TeamFactory, TeamMembershipFactory
from users.models import User

pytestmark = pytest.mark.django_db


def test_create_team_saves_its_details(user: User) -> None:
    team = create_team(slug="platform", name="Platform", description="Runs it.", created_by=user)

    assert Team.objects.values_list("slug", "name", "description").get(pk=team.pk) == (
        "platform",
        "Platform",
        "Runs it.",
    )


def test_description_is_optional(user: User) -> None:
    team = create_team(slug="platform", name="Platform", created_by=user)

    assert team.description == ""


def test_creator_becomes_the_only_maintainer(user: User) -> None:
    team = create_team(slug="platform", name="Platform", created_by=user)

    assert list(team.memberships.values_list("user", "role")) == [(user.pk, TeamRole.MAINTAINER)]


def test_taken_slug_is_a_conflict_on_the_slug_field(user: User) -> None:
    TeamFactory.create(slug="platform")

    with pytest.raises(ConflictError, match=r"^A team with this slug already exists\.$") as info:
        create_team(slug="platform", name="Other", created_by=user)

    assert info.value.field == "slug"
    assert Team.objects.count() == 1


# --- update_team ----------------------------------------------------------


def test_maintainer_changes_name_and_description() -> None:
    membership = TeamMembershipFactory.create(role=TeamRole.MAINTAINER, team__name="Old")

    update_team(team=membership.team, actor=membership.user, name="New", description="Runs it.")

    assert Team.objects.values_list("name", "description").get(pk=membership.team.pk) == (
        "New",
        "Runs it.",
    )


def test_none_leaves_a_field_as_it_is() -> None:
    membership = TeamMembershipFactory.create(
        role=TeamRole.MAINTAINER, team__name="Platform", team__description="Runs it."
    )

    update_team(team=membership.team, actor=membership.user)

    assert Team.objects.values_list("name", "description").get(pk=membership.team.pk) == (
        "Platform",
        "Runs it.",
    )


def test_member_cannot_change_the_team() -> None:
    membership = TeamMembershipFactory.create(role=TeamRole.MEMBER, team__name="Platform")

    with pytest.raises(PermissionDenied, match=r"^Only the team's maintainers can change it\.$"):
        update_team(team=membership.team, actor=membership.user, name="Mine now")
    assert Team.objects.get(pk=membership.team.pk).name == "Platform"
