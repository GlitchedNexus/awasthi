import pytest
from django.contrib.auth.models import Permission
from pytest_django import DjangoAssertNumQueries
from rest_framework.test import APIClient

from deployments.models import Deployment
from registry.models import ApplicationStatus
from teams.models import TeamRole
from tests.conftest import TokenClient, api_datetime
from tests.deployments.factories import ConfigRevisionFactory, config
from tests.environments.factories import PlacementFactory
from tests.teams.factories import TeamMembershipFactory
from users.models import User

pytestmark = pytest.mark.django_db
URL = "/api/v1/deployments/pay/targets/"
DATA = {"revision": 1, "environment": "dev", "cluster": "east"}


@pytest.fixture
def manager(user: User, token_client: TokenClient) -> APIClient:
    user.user_permissions.add(Permission.objects.get(codename="manage_any_team"))
    return token_client("registry:read registry:write")


def test_select_and_rollback(
    user: User, auth_client: APIClient, django_assert_num_queries: DjangoAssertNumQueries
) -> None:
    # Given a maintainer, two placements and two revisions
    team = TeamMembershipFactory.create(user=user, role=TeamRole.MAINTAINER).team
    east = PlacementFactory.create(
        cluster__code="east",
        environment__application__code="pay",
        environment__application__owner_team=team,
    )
    PlacementFactory.create(cluster__code="west", environment=east.environment)
    ConfigRevisionFactory.create(application=east.environment.application)
    ConfigRevisionFactory.create(application=east.environment.application, number=2)
    # When deploying different versions then rolling east back
    first = auth_client.post(URL, {**DATA, "revision": 2})
    second = auth_client.post(URL, {**DATA, "cluster": "west", "revision": 2})
    rollback = auth_client.post(URL, DATA)
    # Then each placement has one independent request
    assert first.status_code == second.status_code == rollback.status_code == 202
    assert first.json()["revision"] == 2
    target = Deployment.objects.get(placement=east)
    assert str(target) == "pay v1 on east/pay-dev"
    assert rollback.json() == {
        **DATA,
        "namespace": "pay-dev",
        "status": "queued",
        "rollout": {},
        "requested_by": user.username,
        "updated_at": api_datetime(target.updated_at),
    }
    with django_assert_num_queries(3):
        read = auth_client.get(URL)
    assert read.status_code == 200
    assert read.json()["results"] == [rollback.json(), second.json()]


@pytest.mark.parametrize(
    ("method", "scope"), [("get", "registry:write"), ("post", "registry:read")]
)
def test_access(
    method: str,
    scope: str,
    api_client: APIClient,
    token_client: TokenClient,
    auth_client: APIClient,
) -> None:
    # Given another team's app
    PlacementFactory.create(environment__application__code="pay")
    # When a caller lacks credentials, scope or team membership
    anonymous = getattr(api_client, method)(URL)
    denied = getattr(token_client(scope), method)(URL)
    hidden = getattr(auth_client, method)(URL)
    # Then its targets stay private
    assert anonymous.status_code == 401
    assert denied.status_code == 403
    assert hidden.status_code == 404


def test_member(user: User, auth_client: APIClient) -> None:
    # Given a member
    PlacementFactory.create(
        environment__application__code="pay", environment__application__technical_contact=user
    )
    # When attempting a deployment
    denied = auth_client.post(URL, DATA)
    # Then membership only allows reads
    assert auth_client.get(URL).status_code == 200
    assert denied.status_code == 403
    assert denied.json() == {"detail": "Only managers of the owning team can deploy."}


def test_scoping(manager: APIClient) -> None:
    # Given another app with the same environment and cluster
    other = PlacementFactory.create(cluster__code="east")
    ConfigRevisionFactory.create(application=other.environment.application)
    PlacementFactory.create(environment__application__code="pay", cluster__code="west")
    # When attempting to mix placements and revisions across apps
    missing = manager.post(URL, DATA)
    wrong_revision = manager.post(URL, {**DATA, "cluster": "west"})
    invalid = manager.post(URL, {**DATA, "revision": 0})
    # Then nothing is queued
    assert missing.status_code == wrong_revision.status_code == 404
    assert missing.json() == {"detail": "Unknown placement."}
    assert wrong_revision.json() == {"revision": ["Unknown revision."]}
    assert invalid.status_code == 400
    assert list(invalid.json()) == ["revision"]
    assert not Deployment.objects.exists()


@pytest.mark.parametrize(
    ("enabled", "status", "message"),
    [
        (False, ApplicationStatus.APPROVED, {"cluster": ["This cluster is disabled."]}),
        (True, ApplicationStatus.SUSPENDED, {"detail": "The application must be approved."}),
    ],
)
def test_blocked(
    manager: APIClient, enabled: bool, status: ApplicationStatus, message: dict[str, object]
) -> None:
    # Given an unavailable target
    placement = PlacementFactory.create(
        cluster__code="east",
        cluster__enabled=enabled,
        environment__application__code="pay",
        environment__application__status=status,
    )
    ConfigRevisionFactory.create(application=placement.environment.application)
    # When requesting a deployment
    response = manager.post(URL, DATA)
    # Then it is blocked
    assert response.status_code == 409
    assert response.json() == message


@pytest.mark.parametrize(
    ("replicas", "cpu", "memory", "expected"),
    [(2, 250, 256, 202), (3, 1, 1, 409), (2, 251, 1, 409), (2, 1, 257, 409), (0, 9999, 9999, 202)],
)
def test_capacity(manager: APIClient, replicas: int, cpu: int, memory: int, expected: int) -> None:
    # Given two workloads on a micro placement with identical replica counts
    placement = PlacementFactory.create(
        cluster__code="east", environment__application__code="pay", profile_id="micro"
    )
    spec = config()
    job = spec["workloads"]["jobs"]
    job.update(replicas=replicas, limits={"cpu_millicores": cpu, "memory_mib": memory})
    spec["workloads"]["other"] = {**job, "replicas": replicas}
    # When the combined request reaches the limit or exceeds a single dimension
    ConfigRevisionFactory.create(application=placement.environment.application, config=spec)
    response = manager.post(URL, DATA)
    # Then the profile is enforced before queuing
    assert response.status_code == expected


def test_valid_web_and_numeric_worker(manager: APIClient) -> None:
    # Given a web workload with a Service and a worker with a numeric prefix
    placement = PlacementFactory.create(cluster__code="east", environment__application__code="pay")
    spec = config()
    worker = spec["workloads"].pop("jobs")
    spec["workloads"] = {
        "2jobs": worker,
        "api": {**worker, "type": "web", "ports": [{"name": "http", "containerPort": 8080}]},
    }
    ConfigRevisionFactory.create(application=placement.environment.application, config=spec)
    # When selecting this revision
    response = manager.post(URL, DATA)
    # Then both workloads fit and only the Service name needs a leading letter
    assert response.status_code == 202
    assert response.json()["status"] == "queued"
