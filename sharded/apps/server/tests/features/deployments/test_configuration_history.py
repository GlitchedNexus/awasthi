import pytest
from pytest_django import DjangoAssertNumQueries
from rest_framework.test import APIClient

from deployments.models import ConfigRevision
from registry.models import Application, ApplicationStatus
from teams.models import TeamRole
from tests.conftest import TokenClient, api_datetime
from tests.deployments.factories import ConfigRevisionFactory, config
from tests.registry.factories import ApplicationFactory
from tests.teams.factories import TeamMembershipFactory
from users.models import User

pytestmark = pytest.mark.django_db
ROOT = "/api/v1/deployments/pay/revisions/"
DETAIL = ROOT + "1/"
LATEST = ROOT + "latest/"


@pytest.fixture
def app(user: User) -> Application:
    team = TeamMembershipFactory.create(user=user, role=TeamRole.MAINTAINER).team
    return ApplicationFactory.create(code="pay", owner_team=team, status=ApplicationStatus.APPROVED)


@pytest.mark.parametrize(
    ("method", "url", "scope"),
    [
        ("get", ROOT, "registry:write"),
        ("get", DETAIL, "registry:write"),
        ("get", LATEST, "registry:write"),
        ("post", ROOT, "registry:read"),
    ],
)
def test_access(
    method: str,
    url: str,
    scope: str,
    api_client: APIClient,
    token_client: TokenClient,
    auth_client: APIClient,
) -> None:
    # Given another team's approved app with configuration
    ConfigRevisionFactory.create(application__code="pay")
    # When trying anonymous, incorrectly scoped and out-of-team access
    anonymous = getattr(api_client, method)(url)
    limited = getattr(token_client(scope), method)(url)
    outsider = getattr(auth_client, method)(url)
    # Then the catalog does not expose deployment configuration
    assert anonymous.status_code == 401
    assert limited.status_code == 403
    assert "scope" in limited.json()["detail"]
    assert outsider.status_code == 404


def test_publish(app: Application, user: User, token_client: TokenClient) -> None:
    # Given an approved application without any placement and another application's history
    client = token_client("registry:read registry:write")
    ConfigRevisionFactory.create(application__owner_team=app.owner_team, number=4)
    spec = config()
    spec["workloads"]["jobs"].pop("replicas")
    spec["workloads"]["api"] = {
        "type": "web",
        "image": "localhost:5000/pay/api@sha256:" + "a" * 64,
        "replicas": 2,
        "limits": {"cpu_millicores": 500, "memory_mib": 256},
        "command": ["serve", "--verbose"],
        "ports": [
            {"name": "http", "containerPort": 8080},
            {"name": "metrics", "containerPort": 9090},
        ],
        "env": {"LOG_LEVEL": "info"},
        "secrets": {"DB": {"secretRef": "database", "key": "url"}},
    }
    # When publishing two snapshots
    first = client.post(ROOT, {"config": spec, "base_revision": 0}, format="json")
    second = client.post(ROOT, {"config": config(), "base_revision": 1}, format="json")
    # Then numbers are local to the application and the original stays available
    assert first.status_code == second.status_code == 201
    spec["workloads"]["jobs"]["replicas"] = 1
    revision = ConfigRevision.objects.get(application=app, number=1)
    assert first.json() == {
        "application": "pay",
        "number": 1,
        "created_by": user.username,
        "created_at": api_datetime(revision.created_at),
        "config": spec,
    }
    assert second.json()["number"] == 2
    assert client.get(DETAIL).json() == first.json()
    assert client.get(LATEST).json() == second.json()
    assert client.get(ROOT).json()["results"] == [second.json(), first.json()]
    assert client.get(ROOT + "4/").status_code == 404
    assert client.patch(DETAIL, {}, format="json").status_code == 405
    assert client.delete(DETAIL).status_code == 405


def test_missing(app: Application, auth_client: APIClient) -> None:
    # Given an application with no revisions
    # When retrieving the latest or a missing number
    latest = auth_client.get(LATEST)
    # Then the history is empty
    assert latest.status_code == 404
    assert auth_client.get(DETAIL).status_code == 404
    assert auth_client.get(ROOT + "bad/").status_code == 404
    assert auth_client.get(ROOT).json()["results"] == []


def test_member(user: User, auth_client: APIClient) -> None:
    # Given a team member who is not a maintainer
    ConfigRevisionFactory.create(application__code="pay", application__technical_contact=user)
    # When reading and attempting to publish
    read = auth_client.get(DETAIL)
    denied = auth_client.post(ROOT, {"config": config()}, format="json")
    # Then only the read succeeds
    assert read.status_code == 200
    assert denied.status_code == 403
    assert denied.json() == {
        "detail": "Only managers of the owning team can publish configuration."
    }


def test_history_queries(
    app: Application, auth_client: APIClient, django_assert_num_queries: DjangoAssertNumQueries
) -> None:
    # Given multiple revisions with different authors
    ConfigRevisionFactory.create(application=app)
    ConfigRevisionFactory.create(application=app, number=2)
    # When listing revisions
    with django_assert_num_queries(5):
        response = auth_client.get(ROOT)
    # Then author and application fields do not require extra queries per revision
    assert response.status_code == 200
    assert [r["number"] for r in response.json()["results"]] == [2, 1]


@pytest.mark.parametrize(
    "status",
    [ApplicationStatus.DRAFT, ApplicationStatus.SUSPENDED, ApplicationStatus.DECOMMISSIONED],
)
def test_approval(user: User, auth_client: APIClient, status: ApplicationStatus) -> None:
    # Given an application outside approved status
    team = TeamMembershipFactory.create(user=user, role=TeamRole.MAINTAINER).team
    ApplicationFactory.create(code="pay", owner_team=team, status=status)
    # When publishing
    response = auth_client.post(ROOT, {"config": config()}, format="json")
    # Then nothing is stored
    assert response.status_code == 409
    assert response.json() == {"detail": "The application must be approved."}
    assert not ConfigRevision.objects.exists()


def test_stale_base(app: Application, auth_client: APIClient) -> None:
    # Given a newer revision
    ConfigRevisionFactory.create(application=app)
    # When saving against an outdated version
    stale = auth_client.post(ROOT, {"base_revision": 0, "config": config()}, format="json")
    # Then the user must refresh or deliberately publish without the precondition
    assert stale.status_code == 409
    assert stale.json() == {
        "base_revision": ["The configuration has changed. Refresh before saving."]
    }
    assert ConfigRevision.objects.count() == 1
    assert auth_client.post(ROOT, {"config": config()}, format="json").json()["number"] == 2


def test_invalid_input(app: Application, auth_client: APIClient) -> None:
    # Given a literal value instead of a secret reference
    spec = config()
    spec["workloads"]["jobs"]["secrets"] = {"TOKEN": "do-not-store"}
    # When publishing
    response = auth_client.post(ROOT, {"config": spec}, format="json")
    # Then the error names the field without echoing the value
    assert response.status_code == 400
    assert response.json() == {
        "config": [
            "workloads.jobs.secrets.TOKEN: Input should be a valid dictionary or instance of SecretReference"
        ]
    }
    assert not ConfigRevision.objects.exists()


def test_unknown_input(app: Application, auth_client: APIClient) -> None:
    # Given a misspelled precondition
    # When publishing a complete configuration
    response = auth_client.post(ROOT, {"config": config(), "baseRevision": 0}, format="json")
    # Then the write is rejected instead of silently dropping the guard
    assert response.status_code == 400
    assert response.json() == {"baseRevision": ["Unknown field."]}
    assert not ConfigRevision.objects.exists()


def test_defaults_and_zero_replicas(app: Application, auth_client: APIClient) -> None:
    # Given only required fields and an explicitly scaled-down workload
    spec = config()
    spec["workloads"]["jobs"] = {
        "type": "worker",
        "image": "example/jobs:1",
        "replicas": 0,
        "limits": {"cpu_millicores": 250, "memory_mib": 128},
    }
    # When publishing
    response = auth_client.post(ROOT, {"config": spec}, format="json")
    # Then defaults are stored, preserving the explicit zero
    expected = config()
    expected["workloads"]["jobs"]["replicas"] = 0
    assert response.status_code == 201
    assert response.json()["config"] == expected
    assert ConfigRevision.objects.get().config == expected
