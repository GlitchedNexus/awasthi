"""Feature: reviewers see the applications waiting for them, longest waiting first."""

from datetime import timedelta

import pytest
from django.contrib.auth.models import Group
from django.urls import reverse
from django.utils import timezone
from pytest_django import DjangoAssertNumQueries
from rest_framework.test import APIClient

from registry.models import Application, ApplicationStatus
from tests.registry.factories import ApplicationFactory
from tests.teams.factories import TeamMembershipFactory
from users.models import User

pytestmark = pytest.mark.django_db

S = ApplicationStatus
QUEUE = "v1:approvals:review-queue-list"


def _be_a_reviewer(user: User) -> None:
    user.groups.add(Group.objects.get(name="Reviewers"))


def _submitted(code: str, minutes_ago: int) -> Application:
    application = ApplicationFactory.create(code=code, status=S.SUBMITTED)
    submitted_at = timezone.now() - timedelta(minutes=minutes_ago)
    Application.objects.filter(pk=application.pk).update(updated_at=submitted_at)
    return application


def test_reviewer_sees_what_waits_for_them(auth_client: APIClient, user: User) -> None:
    # Given I'm a reviewer; two applications wait, one is mine, one is approved
    _be_a_reviewer(user)
    _submitted("recent", minutes_ago=1)
    _submitted("oldest", minutes_ago=30)
    mine = _submitted("mine", minutes_ago=60)
    TeamMembershipFactory.create(team=mine.owner_team, user=user)
    ApplicationFactory.create(code="done", status=S.APPROVED)

    # When I open my queue
    response = auth_client.get(reverse(QUEUE))

    # Then I see the others' waiting ones, longest waiting first, and what I may decide
    results = response.json()["results"]
    assert response.status_code == 200
    assert [(app["code"], app["status"]) for app in results] == [
        ("oldest", "submitted"),
        ("recent", "submitted"),
    ]
    assert results[0]["outcomes"] == ["approve", "reject", "request_changes"]


def test_only_reviewers_have_a_queue(auth_client: APIClient) -> None:
    # Given I'm not a reviewer

    # When I open the queue
    response = auth_client.get(reverse(QUEUE))

    # Then I'm not allowed
    assert response.status_code == 403
    assert response.json() == {"detail": "Only reviewers have a review queue."}


@pytest.mark.parametrize("applications", [1, 5])
def test_the_queue_takes_the_same_queries_however_long_it_is(
    auth_client: APIClient,
    user: User,
    django_assert_num_queries: DjangoAssertNumQueries,
    applications: int,
) -> None:
    # Given I'm a reviewer, with applications waiting
    _be_a_reviewer(user)
    ApplicationFactory.create_batch(applications, status=S.SUBMITTED)

    # When I open my queue
    # Then my permissions (direct and through groups), a count, and the
    # applications with their team and contact: none per application
    with django_assert_num_queries(4):
        response = auth_client.get(reverse(QUEUE))
    assert len(response.json()["results"]) == applications
