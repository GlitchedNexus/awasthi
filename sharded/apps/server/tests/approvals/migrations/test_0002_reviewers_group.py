"""Tests for approvals/migrations/0002_reviewers_group.py."""

import pytest
from django.contrib.auth.models import Group

pytestmark = pytest.mark.django_db


def test_reviewers_group_has_the_permissions_to_review_in_the_admin() -> None:
    group = Group.objects.get(name="Reviewers")

    assert set(group.permissions.values_list("content_type__app_label", "codename")) == {
        ("approvals", "decide"),
        ("approvals", "add_approvaldecision"),
        ("approvals", "view_approvaldecision"),
        ("registry", "view_application"),
    }
