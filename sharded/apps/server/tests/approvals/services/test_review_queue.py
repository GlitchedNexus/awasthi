"""Tests for approvals/services/review_queue.py."""

from datetime import timedelta

import pytest
from django.core.exceptions import PermissionDenied
from django.test import override_settings
from django.utils import timezone

from approvals.services import review_queue
from registry.models import Application, ApplicationStatus
from tests.registry.factories import ApplicationFactory
from tests.teams.factories import TeamMembershipFactory
from tests.users.factories import UserFactory
from users.models import User

pytestmark = pytest.mark.django_db

S = ApplicationStatus


def _codes(reviewer: User) -> list[str]:
    return list(review_queue(reviewer=reviewer).values_list("code", flat=True))


def _submitted(code: str, minutes_ago: int) -> Application:
    application = ApplicationFactory.create(code=code, status=S.SUBMITTED)
    # updated_at is set on save; set it directly to fake when it was submitted.
    submitted_at = timezone.now() - timedelta(minutes=minutes_ago)
    Application.objects.filter(pk=application.pk).update(updated_at=submitted_at)
    return application


@pytest.mark.parametrize("status", [s for s in S if s != S.SUBMITTED])
def test_only_submitted_applications_wait(reviewer: User, status: ApplicationStatus) -> None:
    ApplicationFactory.create(status=status)

    assert _codes(reviewer) == []


def test_longest_waiting_comes_first(reviewer: User) -> None:
    _submitted("recent", minutes_ago=1)
    _submitted("oldest", minutes_ago=60)
    _submitted("middle", minutes_ago=10)

    assert _codes(reviewer) == ["oldest", "middle", "recent"]


def test_own_teams_applications_are_left_out(reviewer: User) -> None:
    own = _submitted("own", minutes_ago=2)
    _submitted("other", minutes_ago=1)
    TeamMembershipFactory.create(team=own.owner_team, user=reviewer)

    assert _codes(reviewer) == ["other"]


@override_settings(APPROVALS_ALLOW_SELF_REVIEW=True)
def test_own_teams_applications_stay_when_self_review_is_allowed(reviewer: User) -> None:
    own = _submitted("own", minutes_ago=1)
    TeamMembershipFactory.create(team=own.owner_team, user=reviewer)

    assert _codes(reviewer) == ["own"]


def test_only_reviewers_have_a_queue() -> None:
    with pytest.raises(PermissionDenied, match=r"^Only reviewers have a review queue\.$"):
        review_queue(reviewer=UserFactory.create())
