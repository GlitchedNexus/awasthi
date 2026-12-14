"""Tests for teams/models/team_membership.py."""

import pytest
from django.db import IntegrityError
from django.db.models import ProtectedError

from teams.models import TeamMembership, TeamRole
from tests.teams.factories import TeamFactory, TeamMembershipFactory
from tests.users.factories import UserFactory

pytestmark = pytest.mark.django_db


def test_str_names_user_team_and_role() -> None:
    membership = TeamMembershipFactory.build(
        user=UserFactory.build(username="ada"),
        team=TeamFactory.build(slug="platform"),
        role=TeamRole.MAINTAINER,
    )

    assert str(membership) == "ada in platform (maintainer)"


def test_new_members_are_plain_members_by_default() -> None:
    membership = TeamMembership.objects.create(team=TeamFactory.create(), user=UserFactory.create())

    assert membership.role == TeamRole.MEMBER


def test_user_can_join_a_team_only_once() -> None:
    membership = TeamMembershipFactory.create()

    with pytest.raises(IntegrityError, match="teams_teammembership_unique_user"):
        TeamMembershipFactory.create(team=membership.team, user=membership.user)


def test_database_rejects_unknown_role() -> None:
    with pytest.raises(IntegrityError, match="teams_teammembership_role_valid"):
        TeamMembershipFactory.create(role="owner")


def test_user_with_memberships_cannot_be_deleted() -> None:
    membership = TeamMembershipFactory.create()

    with pytest.raises(ProtectedError):
        membership.user.delete()


def test_deleting_a_team_deletes_its_memberships() -> None:
    membership = TeamMembershipFactory.create()

    membership.team.delete()

    assert not TeamMembership.objects.filter(pk=membership.pk).exists()


def test_active_maintainers_excludes_members_and_inactive_users() -> None:
    team = TeamFactory.create()
    active = TeamMembershipFactory.create(team=team, role=TeamRole.MAINTAINER)
    TeamMembershipFactory.create(team=team, role=TeamRole.MAINTAINER, user__is_active=False)
    TeamMembershipFactory.create(team=team, role=TeamRole.MEMBER)

    assert list(TeamMembership.objects.active_maintainers()) == [active]
