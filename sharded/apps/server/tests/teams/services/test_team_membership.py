"""Tests for teams/services/team_membership.py."""

import pytest
from django.contrib.auth.models import Permission
from django.core.exceptions import PermissionDenied

from core.exceptions import ConflictError
from teams.models import Team, TeamMembership, TeamRole
from teams.services import add_member, change_member_role, remove_member
from tests.teams.factories import TeamFactory, TeamMembershipFactory
from tests.users.factories import UserFactory
from users.models import User

pytestmark = pytest.mark.django_db

MAINTAINER = TeamRole.MAINTAINER
MEMBER = TeamRole.MEMBER
# Anchored: pytest.raises(match=) searches, so it would also accept a longer message.
NOT_MAINTAINER = r"^Only the team's maintainers can manage its members\.$"
LAST_MAINTAINER = r"^A team must keep at least one active maintainer\.$"


@pytest.fixture
def team() -> Team:
    return TeamFactory.create()


@pytest.fixture
def maintainer(team: Team) -> TeamMembership:
    return TeamMembershipFactory.create(team=team, role=MAINTAINER)


@pytest.fixture
def member(team: Team) -> TeamMembership:
    return TeamMembershipFactory.create(team=team, role=MEMBER)


def _roles(team: Team) -> set[tuple[int, str]]:
    return set(team.memberships.values_list("user", "role"))


# --- add_member -------------------------------------------------------------


@pytest.mark.parametrize("role", [MAINTAINER, MEMBER])
def test_maintainer_adds_member_with_role(
    team: Team, maintainer: TeamMembership, role: TeamRole
) -> None:
    user = UserFactory.create()

    membership = add_member(team=team, user=user, role=role, actor=maintainer.user)

    assert (membership.team, membership.user, membership.role) == (team, user, role)
    assert _roles(team) == {(maintainer.user_id, MAINTAINER), (user.pk, role)}


def test_member_cannot_add_members(team: Team, member: TeamMembership) -> None:
    with pytest.raises(PermissionDenied, match=NOT_MAINTAINER):
        add_member(team=team, user=UserFactory.create(), role=MEMBER, actor=member.user)

    assert _roles(team) == {(member.user_id, MEMBER)}


def test_adding_an_existing_member_is_a_conflict_on_the_user_field(
    team: Team, maintainer: TeamMembership, member: TeamMembership
) -> None:
    with pytest.raises(
        ConflictError, match=r"^This user is already a member of the team\.$"
    ) as info:
        add_member(team=team, user=member.user, role=MAINTAINER, actor=maintainer.user)

    assert info.value.field == "user"
    assert _roles(team) == {(maintainer.user_id, MAINTAINER), (member.user_id, MEMBER)}


def test_member_of_another_team_can_be_added(team: Team, maintainer: TeamMembership) -> None:
    elsewhere = TeamMembershipFactory.create(role=MEMBER)

    add_member(team=team, user=elsewhere.user, role=MEMBER, actor=maintainer.user)

    assert _roles(team) == {(maintainer.user_id, MAINTAINER), (elsewhere.user_id, MEMBER)}


# --- change_member_role -----------------------------------------------------


def test_maintainer_promotes_member(maintainer: TeamMembership, member: TeamMembership) -> None:
    changed = change_member_role(membership=member, role=MAINTAINER, actor=maintainer.user)

    assert changed.role == MAINTAINER
    assert _roles(member.team) == {
        (maintainer.user_id, MAINTAINER),
        (member.user_id, MAINTAINER),
    }


def test_maintainer_steps_down_when_another_maintainer_remains(team: Team) -> None:
    first = TeamMembershipFactory.create(team=team, role=MAINTAINER)
    second = TeamMembershipFactory.create(team=team, role=MAINTAINER)

    change_member_role(membership=first, role=MEMBER, actor=first.user)

    assert _roles(team) == {(first.user_id, MEMBER), (second.user_id, MAINTAINER)}


def test_last_maintainer_cannot_step_down(team: Team, maintainer: TeamMembership) -> None:
    with pytest.raises(ConflictError, match=LAST_MAINTAINER):
        change_member_role(membership=maintainer, role=MEMBER, actor=maintainer.user)

    assert _roles(team) == {(maintainer.user_id, MAINTAINER)}


def test_last_maintainer_can_keep_their_role(team: Team, maintainer: TeamMembership) -> None:
    changed = change_member_role(membership=maintainer, role=MAINTAINER, actor=maintainer.user)

    assert changed.role == MAINTAINER


def test_member_cannot_change_roles(member: TeamMembership) -> None:
    with pytest.raises(PermissionDenied, match=NOT_MAINTAINER):
        change_member_role(membership=member, role=MAINTAINER, actor=member.user)

    assert _roles(member.team) == {(member.user_id, MEMBER)}


def test_role_change_uses_the_saved_role_not_a_stale_copy(team: Team) -> None:
    # Another request promoted the second user after we loaded `stale`.
    first = TeamMembershipFactory.create(team=team, role=MAINTAINER)
    second = TeamMembershipFactory.create(team=team, role=MEMBER)
    stale = TeamMembership.objects.get(pk=first.pk)
    TeamMembership.objects.filter(pk=second.pk).update(role=MAINTAINER)
    TeamMembership.objects.filter(pk=first.pk).update(role=MEMBER)

    with pytest.raises(PermissionDenied, match=NOT_MAINTAINER):
        change_member_role(membership=stale, role=MAINTAINER, actor=first.user)


# --- remove_member ----------------------------------------------------------


def test_maintainer_removes_member(maintainer: TeamMembership, member: TeamMembership) -> None:
    remove_member(membership=member, actor=maintainer.user)

    assert _roles(member.team) == {(maintainer.user_id, MAINTAINER)}


def test_member_can_leave(maintainer: TeamMembership, member: TeamMembership) -> None:
    remove_member(membership=member, actor=member.user)

    assert _roles(member.team) == {(maintainer.user_id, MAINTAINER)}


def test_member_cannot_remove_someone_else(team: Team, maintainer: TeamMembership) -> None:
    first = TeamMembershipFactory.create(team=team, role=MEMBER)
    second = TeamMembershipFactory.create(team=team, role=MEMBER)

    with pytest.raises(PermissionDenied, match=NOT_MAINTAINER):
        remove_member(membership=second, actor=first.user)

    assert len(_roles(team)) == 3


def test_maintainer_leaves_when_another_maintainer_remains(team: Team) -> None:
    first = TeamMembershipFactory.create(team=team, role=MAINTAINER)
    second = TeamMembershipFactory.create(team=team, role=MAINTAINER)

    remove_member(membership=first, actor=first.user)

    assert _roles(team) == {(second.user_id, MAINTAINER)}


def test_last_maintainer_cannot_leave(maintainer: TeamMembership, member: TeamMembership) -> None:
    with pytest.raises(ConflictError, match=LAST_MAINTAINER):
        remove_member(membership=maintainer, actor=maintainer.user)

    assert _roles(maintainer.team) == {(maintainer.user_id, MAINTAINER), (member.user_id, MEMBER)}


def test_maintainers_of_other_teams_do_not_count(team: Team, maintainer: TeamMembership) -> None:
    TeamMembershipFactory.create(user=maintainer.user, role=MAINTAINER)

    with pytest.raises(ConflictError, match=LAST_MAINTAINER):
        remove_member(membership=maintainer, actor=maintainer.user)


# --- inactive users ---------------------------------------------------------


def test_inactive_co_maintainer_does_not_keep_the_team_managed(
    team: Team, maintainer: TeamMembership
) -> None:
    TeamMembershipFactory.create(team=team, role=MAINTAINER, user__is_active=False)

    with pytest.raises(ConflictError, match=LAST_MAINTAINER):
        change_member_role(membership=maintainer, role=MEMBER, actor=maintainer.user)


# --- org admins (teams.manage_any_team) -------------------------------------


def _org_admin() -> User:
    user = UserFactory.create()
    user.user_permissions.add(Permission.objects.get(codename="manage_any_team"))
    return user


def test_org_admin_appoints_maintainer_to_stranded_team(team: Team) -> None:
    TeamMembershipFactory.create(team=team, role=MAINTAINER, user__is_active=False)
    new = UserFactory.create()

    add_member(team=team, user=new, role=MAINTAINER, actor=_org_admin())

    assert team.memberships.get(user=new).role == MAINTAINER


def test_org_admin_changes_roles_and_removes_members(
    maintainer: TeamMembership, member: TeamMembership
) -> None:
    admin = _org_admin()

    change_member_role(membership=member, role=MAINTAINER, actor=admin)
    remove_member(membership=maintainer, actor=admin)

    assert _roles(member.team) == {(member.user_id, MAINTAINER)}


def test_org_admin_still_cannot_remove_the_last_active_maintainer(
    maintainer: TeamMembership,
) -> None:
    with pytest.raises(ConflictError, match=LAST_MAINTAINER):
        remove_member(membership=maintainer, actor=_org_admin())
