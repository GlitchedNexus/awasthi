"""Tests for core/models/timestamped.py, through a concrete subclass (Team)."""

from datetime import UTC, datetime

import pytest
from django.utils import timezone

from tests.teams.factories import TeamFactory

pytestmark = pytest.mark.django_db

CREATED = datetime(2026, 1, 1, 9, 0, tzinfo=UTC)
SAVED = datetime(2026, 2, 1, 9, 0, tzinfo=UTC)


def test_creating_sets_both_timestamps(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(timezone, "now", lambda: CREATED)

    team = TeamFactory.create()

    assert (team.created_at, team.updated_at) == (CREATED, CREATED)


def test_saving_moves_updated_at_only(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(timezone, "now", lambda: CREATED)
    team = TeamFactory.create()
    monkeypatch.setattr(timezone, "now", lambda: SAVED)

    team.name = "Renamed"
    team.save()
    team.refresh_from_db()

    assert (team.created_at, team.updated_at) == (CREATED, SAVED)
