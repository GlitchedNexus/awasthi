import pytest
from django.apps import apps
from pytest_django import DjangoAssertNumQueries
from rest_framework.test import APIClient

from teams.models import TeamRole
from tests.conftest import TokenClient, api_datetime
from tests.deployments.factories import ConfigRevisionFactory, DeploymentFactory
from tests.teams.factories import TeamMembershipFactory
from users.models import User

pytestmark = pytest.mark.django_db
URL = "/api/v1/deployments/pay/events/"


def test_history(
    user: User, auth_client: APIClient, django_assert_num_queries: DjangoAssertNumQueries
) -> None:
    # Given two apps and a degraded deployment
    team = TeamMembershipFactory.create(user=user, role=TeamRole.MAINTAINER).team
    DeploymentFactory.create(placement__environment__application__owner_team=team)
    first = DeploymentFactory.create(
        placement__environment__application__code="pay",
        placement__environment__application__owner_team=team,
        placement__cluster__code="east",
        status="applied",
        rollout={"state": "degraded"},
    )
    ConfigRevisionFactory.create(application=first.placement.environment.application, number=2)
    # When the manager requests another revision and reads history
    request = auth_client.post(
        "/api/v1/deployments/pay/targets/", {"environment": "dev", "cluster": "east", "revision": 2}
    )
    with django_assert_num_queries(3):
        response = auth_client.get(URL)
    # Then only this app's events appear and the new request has no stale health
    assert request.status_code == 202
    assert request.json()["rollout"] == {}
    assert response.status_code == 200
    latest, previous = (
        apps.get_model("deployments", "DeploymentEvent")
        .objects.filter(placement=first.placement)
        .order_by("-pgh_id")
    )
    common = {"environment": "dev", "cluster": "east", "namespace": "pay-dev"}
    assert response.json()["results"] == [
        {
            **common,
            "id": latest.pk,
            "recorded_at": api_datetime(latest.pgh_created_at),
            "revision": 2,
            "requested_by": user.username,
            "status": "queued",
            "rollout": {},
        },
        {
            **common,
            "id": previous.pk,
            "recorded_at": api_datetime(previous.pgh_created_at),
            "revision": 1,
            "requested_by": first.requested_by.username,
            "status": "applied",
            "rollout": {"state": "degraded"},
        },
    ]


def test_event_access(
    api_client: APIClient, token_client: TokenClient, auth_client: APIClient
) -> None:
    # Given another team's deployment
    DeploymentFactory.create(placement__environment__application__code="pay")
    # When credentials, scope or membership are missing
    anonymous = api_client.get(URL)
    denied = token_client("registry:write").get(URL)
    hidden = auth_client.get(URL)
    # Then the timeline stays private
    assert anonymous.status_code == 401
    assert denied.status_code == 403
    assert hidden.status_code == 404
