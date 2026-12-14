"""Changes to roles and permissions are recorded (users/models/auth_history.py)."""

import pytest
from django.apps import apps
from django.contrib.auth.models import Group, Permission
from django.db import IntegrityError

from tests.users.factories import UserFactory

pytestmark = pytest.mark.django_db


def _labels(event_model: str, **filters: object) -> list[str]:
    return list(
        apps.get_model("users", event_model)
        .objects.filter(**filters)
        .order_by("pgh_id")
        .values_list("pgh_label", flat=True)
    )


def test_joining_and_leaving_a_group_is_recorded() -> None:
    user = UserFactory.create()
    reviewers = Group.objects.get(name="Reviewers")

    user.groups.add(reviewers)
    user.groups.remove(reviewers)

    assert _labels("UserGroupEvent", user=user, group=reviewers) == ["insert", "delete"]


def test_direct_permissions_are_recorded() -> None:
    user = UserFactory.create()
    decide = Permission.objects.get(codename="decide")

    user.user_permissions.add(decide)
    user.user_permissions.remove(decide)

    assert _labels("UserPermissionEvent", user=user, permission=decide) == ["insert", "delete"]


def test_what_a_group_grants_is_recorded() -> None:
    # Adding a permission to a group gives it to every member at once.
    org_admins = Group.objects.get(name="Org admins")
    decide = Permission.objects.get(codename="decide")

    org_admins.permissions.add(decide)

    assert _labels("GroupPermissionEvent", group=org_admins, permission=decide) == ["insert"]


def test_renaming_a_group_is_recorded() -> None:
    group = Group.objects.create(name="Auditors")
    group.name = "Read-only auditors"

    group.save()

    assert list(
        apps.get_model("users", "AuthGroupEvent")
        .objects.filter(pgh_obj_id=group.pk)
        .order_by("pgh_id")
        .values_list("pgh_label", "name")
    ) == [("insert", "Auditors"), ("update", "Read-only auditors")]


def test_role_history_cannot_be_deleted() -> None:
    UserFactory.create().groups.add(Group.objects.get(name="Reviewers"))

    with pytest.raises(IntegrityError, match="users_usergroupevent_no_delete"):
        apps.get_model("users", "UserGroupEvent").objects.all().delete()


def test_history_handles_add_no_permissions_to_grant() -> None:
    assert (
        list(
            Permission.objects.filter(
                content_type__model__in=[
                    "authgroup",
                    "usergroup",
                    "userpermission",
                    "grouppermission",
                ]
            )
        )
        == []
    )
