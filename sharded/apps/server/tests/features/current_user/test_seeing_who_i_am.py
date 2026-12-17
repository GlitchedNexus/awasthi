"""Feature: a client finds out who is signed in, their roles, and what its token allows."""

import pytest
from django.contrib.auth.models import Group
from django.urls import reverse

from tests.conftest import TokenClient
from users.models import User

pytestmark = pytest.mark.django_db


def test_signed_in_user_sees_themselves_and_their_token_scopes(
    user: User, token_client: TokenClient
) -> None:
    # Given a user with no roles, signed in to an app allowed only to read
    client = token_client("registry:read")

    # When the app asks who is signed in
    response = client.get(reverse("v1:users:user-me"))

    # Then it gets the user, and learns it may only read
    assert response.status_code == 200
    assert response.json() == {
        "id": user.pk,
        "username": user.username,
        "email": user.email,
        "first_name": "",
        "last_name": "",
        "groups": [],
        "is_reviewer": False,
        "is_org_admin": False,
        "scopes": ["registry:read"],
    }


@pytest.mark.parametrize(
    ("group", "is_reviewer", "is_org_admin"),
    [("Reviewers", True, False), ("Org admins", False, True)],
)
def test_users_roles_are_shown(
    user: User, token_client: TokenClient, group: str, is_reviewer: bool, is_org_admin: bool
) -> None:
    # Given a user with a role (the groups are created by migrations)
    user.groups.add(Group.objects.get(name=group))

    # When the app asks who is signed in
    response = token_client("registry:read").get(reverse("v1:users:user-me"))

    # Then it sees the role, so it can offer what the role allows
    body = response.json()
    assert response.status_code == 200
    assert (body["groups"], body["is_reviewer"], body["is_org_admin"]) == (
        [group],
        is_reviewer,
        is_org_admin,
    )
