"""Tests for teams/migrations/0002_org_admins_group.py."""

import pytest
from django.contrib.auth.models import Group

pytestmark = pytest.mark.django_db


def test_org_admins_group_has_the_permissions_to_manage_teams() -> None:
    group = Group.objects.get(name="Org admins")

    assert set(group.permissions.values_list("content_type__app_label", "codename")) == {
        ("teams", "manage_any_team"),
        ("teams", "view_team"),
        ("teams", "change_team"),
        ("teams", "view_teammembership"),
        ("teams", "add_teammembership"),
        ("teams", "change_teammembership"),
        ("teams", "delete_teammembership"),
        ("users", "view_user"),
    }
