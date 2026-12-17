"""Feature: a team's maintainers (and org admins) manage its members; members can leave.

A team always keeps at least one active maintainer.
"""

import pytest
from django.contrib.auth.models import Group
from django.urls import reverse
from pytest_django import DjangoAssertNumQueries
from rest_framework.test import APIClient

from teams.models import Team, TeamMembership, TeamRole
from tests.conftest import api_datetime
from tests.teams.factories import TeamFactory, TeamMembershipFactory
from tests.users.factories import UserFactory
from users.models import User

pytestmark = pytest.mark.django_db


def _members_url(slug: str = "platform") -> str:
    return reverse("v1:teams:team-membership-list", kwargs={"team_slug": slug})


def _member_url(membership: TeamMembership, slug: str = "platform") -> str:
    return reverse(
        "v1:teams:team-membership-detail", kwargs={"team_slug": slug, "pk": membership.pk}
    )


def _maintained_team(user: User) -> Team:
    """A team called "platform" with ``user`` as its maintainer."""
    return TeamMembershipFactory.create(
        user=user, role=TeamRole.MAINTAINER, team__slug="platform"
    ).team


# --- Seeing members ---------------------------------------------------------


def test_anyone_signed_in_sees_a_teams_members(auth_client: APIClient) -> None:
    # Given a team with a maintainer and a deactivated member, which I'm not in
    team = TeamFactory.create(slug="platform")
    ada = TeamMembershipFactory.create(
        team=team,
        role=TeamRole.MAINTAINER,
        user__username="ada",
        user__first_name="Ada",
        user__last_name="Lovelace",
    )
    bob = TeamMembershipFactory.create(team=team, user__username="bob", user__is_active=False)

    # When I list its members
    response = auth_client.get(_members_url())

    # Then I see both, with who is deactivated, and no email addresses
    assert response.status_code == 200
    assert response.json()["results"] == [
        {
            "id": ada.pk,
            "user": {
                "id": ada.user.pk,
                "username": "ada",
                "first_name": "Ada",
                "last_name": "Lovelace",
                "is_active": True,
            },
            "role": "maintainer",
            "created_at": api_datetime(ada.created_at),
        },
        {
            "id": bob.pk,
            "user": {
                "id": bob.user.pk,
                "username": "bob",
                "first_name": "",
                "last_name": "",
                "is_active": False,
            },
            "role": "member",
            "created_at": api_datetime(bob.created_at),
        },
    ]


@pytest.mark.parametrize("members", [1, 5])
def test_listing_members_takes_the_same_queries_however_many_there_are(
    auth_client: APIClient, django_assert_num_queries: DjangoAssertNumQueries, members: int
) -> None:
    # Given a team with some members
    TeamMembershipFactory.create_batch(members, team=TeamFactory.create(slug="platform"))

    # When I list them
    # Then the team, a count, and the members with their users: no query per member
    with django_assert_num_queries(3):
        response = auth_client.get(_members_url())
    assert len(response.json()["results"]) == members


def test_members_of_an_unknown_team_are_not_found(auth_client: APIClient) -> None:
    # Given no team called "nope"

    # When I list its members
    response = auth_client.get(_members_url("nope"))

    # Then it isn't found
    assert response.status_code == 404
    assert response.json() == {"detail": "No Team matches the given query."}


# --- Adding members ---------------------------------------------------------


def test_maintainer_adds_a_member(auth_client: APIClient, user: User) -> None:
    # Given a team I maintain, and a colleague
    _maintained_team(user)
    UserFactory.create(username="grace")

    # When I add them as a maintainer
    response = auth_client.post(_members_url(), {"user": "grace", "role": "maintainer"})

    # Then they are in the team with that role
    body = response.json()
    assert response.status_code == 201
    assert (body["user"]["username"], body["role"]) == ("grace", "maintainer")


def test_role_defaults_to_member(auth_client: APIClient, user: User) -> None:
    # Given a team I maintain, and a colleague
    _maintained_team(user)
    UserFactory.create(username="grace")

    # When I add them without a role
    response = auth_client.post(_members_url(), {"user": "grace"})

    # Then they are a member
    assert response.status_code == 201
    assert response.json()["role"] == "member"


def test_org_admin_appoints_a_maintainer_to_a_stranded_team(
    auth_client: APIClient, user: User
) -> None:
    # Given an org admin (me), and a team whose only maintainer was deactivated
    user.groups.add(Group.objects.get(name="Org admins"))
    TeamMembershipFactory.create(
        role=TeamRole.MAINTAINER, user__is_active=False, team__slug="platform"
    )
    UserFactory.create(username="grace")

    # When I appoint a new maintainer
    response = auth_client.post(_members_url(), {"user": "grace", "role": "maintainer"})

    # Then the team can be managed again
    assert response.status_code == 201
    assert response.json()["role"] == "maintainer"


def test_member_cannot_add_members(auth_client: APIClient, user: User) -> None:
    # Given a team I'm only a member of
    TeamMembershipFactory.create(user=user, role=TeamRole.MEMBER, team__slug="platform")
    UserFactory.create(username="grace")

    # When I try to add someone
    response = auth_client.post(_members_url(), {"user": "grace"})

    # Then I'm not allowed
    assert response.status_code == 403
    assert response.json() == {"detail": "Only the team's maintainers can manage its members."}


def test_adding_someone_already_in_the_team_is_a_conflict(
    auth_client: APIClient, user: User
) -> None:
    # Given a team I maintain, with grace already in it
    team = _maintained_team(user)
    TeamMembershipFactory.create(team=team, user__username="grace")

    # When I add her again
    response = auth_client.post(_members_url(), {"user": "grace"})

    # Then it is refused as a conflict
    assert response.status_code == 409
    assert response.json() == {"user": ["This user is already a member of the team."]}


@pytest.mark.parametrize(
    ("data", "errors"),
    [
        ({"user": "nobody"}, {"user": ["Object with username=nobody does not exist."]}),
        ({"user": "gone"}, {"user": ["Object with username=gone does not exist."]}),
        ({"user": "grace", "role": "owner"}, {"role": ['"owner" is not a valid choice.']}),
        ({}, {"user": ["This field is required."]}),
    ],
)
def test_adding_someone_who_cant_join_is_rejected(
    auth_client: APIClient, user: User, data: dict[str, str], errors: dict[str, list[str]]
) -> None:
    # Given a team I maintain, a colleague, and a deactivated user
    _maintained_team(user)
    UserFactory.create(username="grace")
    UserFactory.create(username="gone", is_active=False)

    # When I add someone unknown or deactivated, or with an unknown role
    response = auth_client.post(_members_url(), data)

    # Then I'm told which field is wrong
    assert response.status_code == 400
    assert response.json() == errors


# --- Changing roles ---------------------------------------------------------


def test_maintainer_promotes_a_member(auth_client: APIClient, user: User) -> None:
    # Given a team I maintain, with a member
    member = TeamMembershipFactory.create(team=_maintained_team(user))

    # When I make them a maintainer
    response = auth_client.patch(_member_url(member), {"role": "maintainer"})

    # Then they are one
    assert response.status_code == 200
    assert response.json()["role"] == "maintainer"


def test_last_maintainer_cannot_step_down(auth_client: APIClient, user: User) -> None:
    # Given a team where I'm the only maintainer
    team = _maintained_team(user)
    me = TeamMembership.objects.get(team=team, user=user)

    # When I make myself a member
    response = auth_client.patch(_member_url(me), {"role": "member"})

    # Then it is refused: someone must be able to manage the team
    assert response.status_code == 409
    assert response.json() == {"detail": "A team must keep at least one active maintainer."}


def test_member_cannot_change_roles(auth_client: APIClient, user: User) -> None:
    # Given a team I'm a member of
    me = TeamMembershipFactory.create(user=user, role=TeamRole.MEMBER, team__slug="platform")

    # When I make myself a maintainer
    response = auth_client.patch(_member_url(me), {"role": "maintainer"})

    # Then I'm not allowed
    assert response.status_code == 403
    assert response.json() == {"detail": "Only the team's maintainers can manage its members."}


def test_changing_a_role_needs_a_role(auth_client: APIClient, user: User) -> None:
    # Given a team I maintain, with a member
    member = TeamMembershipFactory.create(team=_maintained_team(user))

    # When I send no role
    response = auth_client.patch(_member_url(member), {})

    # Then I'm told it's required
    assert response.status_code == 400
    assert response.json() == {"role": ["This field is required."]}


def test_membership_of_another_team_is_not_found_here(auth_client: APIClient, user: User) -> None:
    # Given a team I maintain, and someone in another team
    _maintained_team(user)
    elsewhere = TeamMembershipFactory.create()

    # When I change their role through my team
    response = auth_client.patch(_member_url(elsewhere), {"role": "maintainer"})

    # Then it isn't found: they aren't in my team
    assert response.status_code == 404
    assert TeamMembership.objects.get(pk=elsewhere.pk).role == TeamRole.MEMBER


# --- Removing members ---------------------------------------------------------


def test_maintainer_removes_a_member(auth_client: APIClient, user: User) -> None:
    # Given a team I maintain, with a member
    member = TeamMembershipFactory.create(team=_maintained_team(user))

    # When I remove them
    response = auth_client.delete(_member_url(member))

    # Then they are no longer in the team
    assert response.status_code == 204
    assert not TeamMembership.objects.filter(pk=member.pk).exists()


def test_member_can_leave(auth_client: APIClient, user: User) -> None:
    # Given a team I'm a member of
    team = TeamMembershipFactory.create(role=TeamRole.MAINTAINER, team__slug="platform").team
    me = TeamMembershipFactory.create(team=team, user=user)

    # When I leave
    response = auth_client.delete(_member_url(me))

    # Then I'm no longer in it
    assert response.status_code == 204
    assert not TeamMembership.objects.filter(pk=me.pk).exists()


def test_member_cannot_remove_someone_else(auth_client: APIClient, user: User) -> None:
    # Given a team I'm a member of, with a maintainer
    team = TeamMembershipFactory.create(user=user, team__slug="platform").team
    maintainer = TeamMembershipFactory.create(team=team, role=TeamRole.MAINTAINER)

    # When I try to remove the maintainer
    response = auth_client.delete(_member_url(maintainer))

    # Then I'm not allowed, and they stay
    assert response.status_code == 403
    assert TeamMembership.objects.filter(pk=maintainer.pk).exists()


def test_last_maintainer_cannot_leave(auth_client: APIClient, user: User) -> None:
    # Given a team where I'm the only maintainer
    team = _maintained_team(user)
    me = TeamMembership.objects.get(team=team, user=user)

    # When I leave
    response = auth_client.delete(_member_url(me))

    # Then it is refused
    assert response.status_code == 409
    assert response.json() == {"detail": "A team must keep at least one active maintainer."}
