"""Tests for teams/models/team.py."""

import pytest
from django.contrib.auth.models import Permission
from django.db import IntegrityError

from teams.models import Team, TeamRole
from tests.teams.factories import TeamFactory, TeamMembershipFactory
from tests.users.factories import UserFactory
from users.models import User

pytestmark = pytest.mark.django_db


def test_str_is_slug() -> None:
    assert str(TeamFactory.build(slug="platform")) == "platform"


def test_teams_are_ordered_by_slug() -> None:
    TeamFactory.create(slug="zeta")
    TeamFactory.create(slug="alpha")

    assert list(Team.objects.values_list("slug", flat=True)) == ["alpha", "zeta"]


def test_slug_must_be_unique() -> None:
    TeamFactory.create(slug="platform")

    with pytest.raises(IntegrityError, match="teams_team_slug_unique"):
        TeamFactory.create(slug="platform")


@pytest.mark.parametrize(
    "slug", ["", "Platform", "-platform", "platform-", "plat_form", "plat.form", "pl atform"]
)
def test_database_rejects_slug_in_other_formats(slug: str) -> None:
    with pytest.raises(IntegrityError, match="teams_team_slug_format"):
        Team.objects.create(slug=slug, name="Platform")


def test_database_rejects_empty_name() -> None:
    with pytest.raises(IntegrityError, match="teams_team_name_not_empty"):
        Team.objects.create(slug="platform", name="")


def test_slug_can_change() -> None:
    team = TeamFactory.create(slug="platform")
    team.slug = "platform-engineering"

    team.save()
    team.refresh_from_db()

    assert team.slug == "platform-engineering"


def test_other_fields_can_change() -> None:
    team = TeamFactory.create(slug="platform", name="Platform")
    team.name = "Platform engineering"

    team.save()
    team.refresh_from_db()

    assert (team.slug, team.name) == ("platform", "Platform engineering")


# --- Team.objects.without_active_maintainer() ------------------------------


def test_teams_without_active_maintainer() -> None:
    managed = TeamFactory.create(slug="managed")
    TeamMembershipFactory.create(team=managed, role=TeamRole.MAINTAINER)
    TeamMembershipFactory.create(team=managed, role=TeamRole.MAINTAINER, user__is_active=False)
    left = TeamFactory.create(slug="left")
    TeamMembershipFactory.create(team=left, role=TeamRole.MAINTAINER, user__is_active=False)
    members_only = TeamFactory.create(slug="members-only")
    TeamMembershipFactory.create(team=members_only, role=TeamRole.MEMBER)
    TeamFactory.create(slug="empty")

    stranded = Team.objects.without_active_maintainer()

    assert list(stranded.values_list("slug", flat=True)) == ["empty", "left", "members-only"]


def test_maintaining_another_team_does_not_count() -> None:
    TeamMembershipFactory.create(team__slug="other", role=TeamRole.MAINTAINER)
    elsewhere = TeamMembershipFactory.create(team__slug="other-2", role=TeamRole.MAINTAINER)
    team = TeamFactory.create(slug="platform")
    TeamMembershipFactory.create(team=team, user=elsewhere.user, role=TeamRole.MEMBER)

    assert list(Team.objects.without_active_maintainer().values_list("slug", flat=True)) == [
        "platform"
    ]


# --- Team.can_be_managed_by() -----------------------------------------------


def _with_manage_any_team(user: User) -> User:
    user.user_permissions.add(Permission.objects.get(codename="manage_any_team"))
    return User.objects.get(pk=user.pk)  # fresh copy: has_perm() caches


def test_active_maintainer_can_manage() -> None:
    membership = TeamMembershipFactory.create(role=TeamRole.MAINTAINER)

    assert membership.team.can_be_managed_by(membership.user) is True


def test_member_cannot_manage() -> None:
    membership = TeamMembershipFactory.create(role=TeamRole.MEMBER)

    assert membership.team.can_be_managed_by(membership.user) is False


def test_inactive_maintainer_cannot_manage() -> None:
    membership = TeamMembershipFactory.create(role=TeamRole.MAINTAINER, user__is_active=False)

    assert membership.team.can_be_managed_by(membership.user) is False


def test_maintainer_of_another_team_cannot_manage() -> None:
    elsewhere = TeamMembershipFactory.create(role=TeamRole.MAINTAINER)

    assert TeamFactory.create().can_be_managed_by(elsewhere.user) is False


def test_org_admin_can_manage_any_team() -> None:
    org_admin = _with_manage_any_team(UserFactory.create())

    assert TeamFactory.create().can_be_managed_by(org_admin) is True


def test_deactivated_org_admin_cannot_manage() -> None:
    org_admin = _with_manage_any_team(UserFactory.create(is_active=False))

    assert TeamFactory.create().can_be_managed_by(org_admin) is False


def test_superuser_can_manage_any_team() -> None:
    superuser = UserFactory.create(is_superuser=True)

    assert TeamFactory.create().can_be_managed_by(superuser) is True
