"""Tests for core/migration_helpers.py."""

from types import ModuleType

import pytest
from django.apps.registry import Apps
from django.contrib.auth.models import Group, Permission
from django.contrib.contenttypes.models import ContentType
from django.db import connection
from django.db.migrations.executor import MigrationExecutor

from core.migration_helpers import delete_group, ensure_group

pytestmark = pytest.mark.django_db


@pytest.fixture
def state_apps() -> Apps:
    """The historical app registry, as data migrations receive it."""
    return MigrationExecutor(connection).loader.project_state().apps


def _permissions(name: str) -> set[tuple[str, str]]:
    return set(
        Group.objects.get(name=name).permissions.values_list("content_type__app_label", "codename")
    )


def test_creates_the_group_with_its_permissions(state_apps: Apps) -> None:
    ensure_group(state_apps, "Auditors", [("teams", "view_team"), ("users", "view_user")])

    assert _permissions("Auditors") == {("teams", "view_team"), ("users", "view_user")}


def test_running_twice_changes_nothing(state_apps: Apps) -> None:
    ensure_group(state_apps, "Auditors", [("teams", "view_team")])
    ensure_group(state_apps, "Auditors", [("teams", "view_team")])

    assert (Group.objects.filter(name="Auditors").count(), _permissions("Auditors")) == (
        1,
        {("teams", "view_team")},
    )


def test_creates_permissions_that_do_not_exist_yet(state_apps: Apps) -> None:
    # As on a fresh database, where Django adds permissions only after migrating.
    Permission.objects.filter(codename="view_team").delete()

    ensure_group(state_apps, "Auditors", [("teams", "view_team")])

    assert _permissions("Auditors") == {("teams", "view_team")}


def test_codename_is_matched_within_its_app(state_apps: Apps) -> None:
    # Codenames are only unique per app.
    Permission.objects.create(
        codename="view_team",
        name="Same codename",
        content_type=ContentType.objects.get(model="user"),
    )

    ensure_group(state_apps, "Auditors", [("teams", "view_team")])

    assert _permissions("Auditors") == {("teams", "view_team")}


def test_unknown_permission_is_an_error(state_apps: Apps) -> None:
    with pytest.raises(LookupError, match=r"^Unknown permissions: \[\('teams', 'fly'\)\]$"):
        ensure_group(state_apps, "Auditors", [("teams", "view_team"), ("teams", "fly")])

    assert not Group.objects.filter(name="Auditors").exists()


def test_no_permissions_gives_an_empty_group(state_apps: Apps) -> None:
    ensure_group(state_apps, "Auditors", [])

    assert _permissions("Auditors") == set()


def test_leaves_the_app_configs_as_they_were(state_apps: Apps) -> None:
    teams = state_apps.get_app_config("teams")
    teams_module = ModuleType("set_before")
    teams.models_module = teams_module

    ensure_group(state_apps, "Auditors", [("teams", "view_team")])

    assert (teams.models_module, state_apps.get_app_config("users").models_module) == (
        teams_module,
        None,
    )


def test_delete_group_removes_only_that_group(state_apps: Apps) -> None:
    ensure_group(state_apps, "Auditors", [])

    delete_group(state_apps, "Auditors")

    assert (
        Group.objects.filter(name="Auditors").exists(),
        Group.objects.filter(name="Reviewers").exists(),
    ) == (False, True)
