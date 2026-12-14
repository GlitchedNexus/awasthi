"""Tests for core/history.py, through tracked models (Team, User, UserGroup)."""

import pghistory
import pytest
from django.apps import apps
from django.db import IntegrityError
from django.test import Client
from django.urls import reverse

from core.history import append_only_triggers, history_options, history_trackers
from teams.models import Team
from tests.teams.factories import TeamFactory
from users.models import User

pytestmark = pytest.mark.django_db

TeamEvent = apps.get_model("teams", "TeamEvent")


def _history(team: Team) -> list[tuple[str, str]]:
    return list(
        TeamEvent.objects.filter(pgh_obj_id=team.pk)
        .order_by("pgh_id")
        .values_list("pgh_label", "name")
    )


def test_creating_records_an_insert() -> None:
    team = TeamFactory.create(name="Platform")

    assert _history(team) == [("insert", "Platform")]


def test_changing_a_field_records_an_update_with_the_new_values() -> None:
    team = TeamFactory.create(name="Platform")
    team.name = "Platform engineering"

    team.save()

    assert _history(team) == [("insert", "Platform"), ("update", "Platform engineering")]


def test_saving_without_changes_records_nothing() -> None:
    # updated_at changes on every save, but isn't part of the history.
    team = TeamFactory.create(name="Platform")

    team.save()

    assert _history(team) == [("insert", "Platform")]


def test_deleting_keeps_the_history_and_records_the_delete() -> None:
    team = TeamFactory.create(name="Platform")
    team_id = team.pk

    team.delete()

    assert list(
        TeamEvent.objects.filter(pgh_obj_id=team_id)
        .order_by("pgh_id")
        .values_list("pgh_label", "name")
    ) == [
        ("insert", "Platform"),
        ("delete", "Platform"),
    ]


def test_bulk_updates_are_recorded_too() -> None:
    team = TeamFactory.create(name="Platform")

    Team.objects.filter(pk=team.pk).update(name="Renamed")

    assert _history(team) == [("insert", "Platform"), ("update", "Renamed")]


def test_history_cannot_be_changed() -> None:
    TeamFactory.create()

    with pytest.raises(IntegrityError, match="teams_teamevent_no_update"):
        TeamEvent.objects.update(name="Rewritten")


def test_history_cannot_be_deleted() -> None:
    TeamFactory.create()

    with pytest.raises(IntegrityError, match="teams_teamevent_no_delete"):
        TeamEvent.objects.all().delete()


def test_append_only_triggers_are_named_after_the_table() -> None:
    triggers = append_only_triggers("teams_teamevent")

    assert [(t.name, str(t.operation), "check_violation" in str(t.func)) for t in triggers] == [
        ("teams_teamevent_no_update", "UPDATE", True),
        ("teams_teamevent_no_delete", "DELETE", True),
    ]


def test_history_records_inserts_updates_and_deletes() -> None:
    assert [type(tracker).__name__ for tracker in history_trackers()] == [
        "InsertEvent",
        "UpdateEvent",
        "DeleteEvent",
    ]


def test_history_options_exclude_fields_and_protect_the_history() -> None:
    options = history_options(User, exclude=["password"])

    assert (
        options["exclude"],
        options["append_only"],
        [trigger.name for trigger in options["meta"]["triggers"]],
    ) == (
        ["password"],
        False,
        ["users_userevent_no_update", "users_userevent_no_delete"],
    )


def test_history_options_leave_out_updated_at() -> None:
    assert history_options(Team, exclude=["description"])["exclude"] == [
        "description",
        "updated_at",
    ]


# --- what is recorded -------------------------------------------------------------


def test_excluded_and_noisy_fields_are_not_recorded() -> None:
    user_event_fields = {f.name for f in apps.get_model("users", "UserEvent")._meta.fields}
    team_event_fields = {f.name for f in TeamEvent._meta.fields}

    assert {"password", "last_login", "updated_at"} & user_event_fields == set()
    assert ("updated_at" in team_event_fields, "created_at" in team_event_fields) == (False, True)


def test_context_records_who_made_the_change() -> None:
    with pghistory.context(user=42, reason="script"):
        team = TeamFactory.create()

    assert TeamEvent.objects.get(pgh_obj_id=team.pk).pgh_context.metadata == {
        "user": 42,
        "reason": "script",
    }


def test_admin_edits_record_the_user_and_url(admin_client: Client, admin_user: User) -> None:
    team = TeamFactory.create(slug="platform", name="Platform")
    url = reverse("admin:teams_team_change", args=[team.pk])

    admin_client.post(
        url,
        {
            "slug": "platform",
            "name": "Renamed",
            "description": "",
            "memberships-TOTAL_FORMS": "0",
            "memberships-INITIAL_FORMS": "0",
        },
    )

    update = TeamEvent.objects.get(pgh_obj_id=team.pk, pgh_label="update")
    assert (update.name, update.pgh_context.metadata) == (
        "Renamed",
        {"user": admin_user.pk, "url": url},
    )
