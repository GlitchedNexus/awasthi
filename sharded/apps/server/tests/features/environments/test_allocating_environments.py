import pytest
from django.contrib.auth.models import Permission
from pytest_django import DjangoAssertNumQueries
from rest_framework.test import APIClient

from environments.models import Environment, Placement
from registry.models import Application, ApplicationStatus
from teams.models import TeamRole
from tests.clusters.factories import ClusterFactory
from tests.conftest import TokenClient, api_datetime
from tests.environments.factories import EnvironmentFactory, PlacementFactory
from tests.registry.factories import ApplicationFactory
from tests.teams.factories import TeamMembershipFactory
from users.models import User

pytestmark = pytest.mark.django_db
ROOT = "/api/v1/environments/pay/"
DETAIL = ROOT + "dev/"
TARGETS = DETAIL + "placements/"
ENDPOINTS = [("get", ROOT), ("post", ROOT), ("get", DETAIL), ("get", TARGETS), ("post", TARGETS)]


@pytest.fixture
def app(user: User) -> Application:
    team = TeamMembershipFactory.create(user=user, role=TeamRole.MAINTAINER).team
    return ApplicationFactory.create(code="pay", owner_team=team, status=ApplicationStatus.APPROVED)


@pytest.fixture
def operator(user: User, token_client: TokenClient) -> APIClient:
    user.user_permissions.add(Permission.objects.get(codename="manage_clusters"))
    return token_client("registry:read registry:write")


@pytest.mark.parametrize(("method", "url"), ENDPOINTS)
def test_visibility(
    method: str, url: str, api_client: APIClient, auth_client: APIClient, token_client: TokenClient
) -> None:
    # Given another team's approved app
    EnvironmentFactory.create(application__code="pay")
    # When a caller lacks authentication, membership or scope
    anonymous = getattr(api_client, method)(url)
    outside = getattr(auth_client, method)(url)
    scope = {"get": "registry:write", "post": "registry:read"}[method]
    limited = getattr(token_client(scope), method)(url)
    # Then no infrastructure details are exposed
    assert anonymous.status_code == 401
    assert outside.status_code == 404
    assert limited.status_code == 403
    assert "scope" in limited.json()["detail"]


def test_create(app: Application, token_client: TokenClient) -> None:
    # Given a maintainer of two apps
    client = token_client("registry:read registry:write")
    EnvironmentFactory.create(application__owner_team=app.owner_team)
    # When creating an environment
    response = client.post(ROOT, {"code": "dev"})
    # Then it belongs to just this application
    env = Environment.objects.get(application=app)
    assert response.status_code == 201
    assert response.json() == {
        "application": "pay",
        "code": "dev",
        "created_at": api_datetime(env.created_at),
    }
    assert client.get(ROOT).json()["results"] == [response.json()]
    assert client.get(DETAIL).json() == response.json()
    assert client.get(TARGETS).json()["results"] == []
    assert client.get(ROOT + "missing/").status_code == 404
    assert client.get(ROOT + "missing/placements/").status_code == 404


def test_member(user: User, auth_client: APIClient) -> None:
    # Given a member without management permission
    EnvironmentFactory.create(application__code="pay", application__technical_contact=user)
    # When reading and trying to add an environment
    read = auth_client.get(DETAIL)
    response = auth_client.post(ROOT, {"code": "prod"})
    # Then only reading is allowed
    assert read.status_code == 200
    assert response.status_code == 403
    assert response.json() == {
        "detail": "Only managers of the owning team can create environments."
    }


def test_admin(user: User, auth_client: APIClient) -> None:
    # Given an org admin outside the team
    user.user_permissions.add(Permission.objects.get(codename="manage_any_team"))
    ApplicationFactory.create(code="pay", status=ApplicationStatus.APPROVED)
    # When adding an environment
    response = auth_client.post(ROOT, {"code": "dev"})
    # Then the operation succeeds
    assert response.status_code == 201
    assert response.json()["code"] == "dev"


@pytest.mark.parametrize("code", ["-invalid", "INVALID", "dev-", "a" * 13, ""])
def test_invalid_code(app: Application, auth_client: APIClient, code: str) -> None:
    # Given an approved application
    # When submitting an invalid environment code
    response = auth_client.post(ROOT, {"code": code})
    # Then the code is refused
    assert response.status_code == 400
    assert list(response.json()) == ["code"]
    assert not Environment.objects.exists()


def test_duplicate(app: Application, auth_client: APIClient) -> None:
    # Given an existing environment
    EnvironmentFactory.create(application=app)
    # When adding the same one twice
    response = auth_client.post(ROOT, {"code": "dev"})
    # Then there is one environment
    assert response.status_code == 409
    assert response.json() == {"code": ["This application already has that environment."]}
    assert Environment.objects.count() == 1


def test_reserved(app: Application, auth_client: APIClient) -> None:
    # Given an application whose namespace would start with kube-
    ApplicationFactory.create(
        code="kube", owner_team=app.owner_team, status=ApplicationStatus.APPROVED
    )
    # When creating an environment
    response = auth_client.post("/api/v1/environments/kube/", {"code": "dev"})
    # Then the reserved prefix is rejected
    assert response.status_code == 409
    assert response.json() == {
        "detail": "This application would produce a reserved Kubernetes namespace."
    }


@pytest.mark.parametrize(
    "status",
    [ApplicationStatus.DRAFT, ApplicationStatus.SUSPENDED, ApplicationStatus.DECOMMISSIONED],
)
def test_requires_approval(user: User, auth_client: APIClient, status: ApplicationStatus) -> None:
    # Given an application outside the approved state
    team = TeamMembershipFactory.create(user=user, role=TeamRole.MAINTAINER).team
    ApplicationFactory.create(code="pay", owner_team=team, status=status)
    # When adding a stage
    response = auth_client.post(ROOT, {"code": "dev"})
    # Then no environment is created
    assert response.status_code == 409
    assert response.json() == {"detail": "The application must be approved."}
    assert not Environment.objects.exists()


def test_assign_multiple_clusters(operator: APIClient) -> None:
    # Given two clusters and several environments
    env = EnvironmentFactory.create(application__code="pay")
    PlacementFactory.create(environment__application=env.application, environment__code="prod")
    PlacementFactory.create()
    ClusterFactory.create(code="east")
    ClusterFactory.create(code="west")
    # When placing one environment on both
    west = operator.post(TARGETS, {"cluster": "west", "namespace": "override"})
    east = operator.post(TARGETS, {"cluster": "east"})
    # Then namespace names are assigned by Sharded and unique within each cluster
    placement = Placement.objects.get(environment=env, cluster__code="west")
    assert west.status_code == east.status_code == 201
    assert west.json() == {
        "cluster": "west",
        "namespace": "pay-dev",
        "profile": "small",
        "created_at": api_datetime(placement.created_at),
    }
    assert east.json()["namespace"] == "pay-dev"
    assert operator.get(TARGETS).json()["results"] == [east.json(), west.json()]


def test_maintainer_cannot_assign(app: Application, auth_client: APIClient) -> None:
    # Given a maintainer with an environment
    EnvironmentFactory.create(application=app)
    # When targeting even an unknown cluster
    response = auth_client.post(TARGETS, {"cluster": "west"})
    # Then cluster access is checked first
    assert response.status_code == 403
    assert response.json() == {"detail": "Only cluster managers can access clusters."}


def test_cluster_failures(operator: APIClient) -> None:
    # Given a disabled cluster
    EnvironmentFactory.create(application__code="pay")
    ClusterFactory.create(code="east", enabled=False)
    # When targeting disabled, missing and invalid clusters
    disabled = operator.post(TARGETS, {"cluster": "east"})
    missing = operator.post(TARGETS, {"cluster": "west"})
    invalid = operator.post(TARGETS, {"cluster": "Invalid"})
    # Then no placement is created
    assert disabled.status_code == 409
    assert disabled.json() == {"cluster": ["This cluster is disabled."]}
    assert missing.status_code == 404
    assert missing.json() == {"cluster": ["Unknown cluster."]}
    assert invalid.status_code == 400
    assert list(invalid.json()) == ["cluster"]
    assert not Placement.objects.exists()


def test_suspended(operator: APIClient) -> None:
    # Given a suspended application with an existing environment
    EnvironmentFactory.create(
        application__code="pay", application__status=ApplicationStatus.SUSPENDED
    )
    ClusterFactory.create(code="east")
    # When assigning a cluster
    response = operator.post(TARGETS, {"cluster": "east"})
    # Then the application must first be reinstated
    assert response.status_code == 409
    assert response.json() == {"detail": "The application must be approved."}


def test_collision(operator: APIClient) -> None:
    # Given two environments with the same derived namespace
    PlacementFactory.create(environment__application__code="pay-api", cluster__code="east")
    EnvironmentFactory.create(application__code="pay", code="api-dev")
    # When assigning the second environment or repeating the original assignment
    collision = operator.post(ROOT + "api-dev/placements/", {"cluster": "east"})
    duplicate = operator.post("/api/v1/environments/pay-api/dev/placements/", {"cluster": "east"})
    # Then neither request can claim the existing namespace
    assert collision.status_code == duplicate.status_code == 409
    assert (
        collision.json()
        == duplicate.json()
        == {"cluster": ["This namespace is already reserved on the cluster."]}
    )
    assert Placement.objects.count() == 1


@pytest.mark.parametrize("url", [ROOT, TARGETS])
def test_lists_load_related_objects_together(
    app: Application,
    auth_client: APIClient,
    django_assert_num_queries: DjangoAssertNumQueries,
    url: str,
) -> None:
    # Given multiple environments and multiple clusters for dev
    dev = EnvironmentFactory.create(application=app)
    EnvironmentFactory.create(application=app, code="prod")
    PlacementFactory.create_batch(2, environment=dev)
    # When listing either collection
    # Then two permissions queries, one parent lookup, a count and one page suffice
    with django_assert_num_queries(5):
        response = auth_client.get(url)
    assert len(response.json()["results"]) == 2


def test_choose_and_reassign(operator: APIClient) -> None:
    # Given two placements for a single environment
    env = EnvironmentFactory.create(application__code="pay")
    PlacementFactory.create(environment=env, cluster__code="east")
    ClusterFactory.create(code="west")
    west = operator.post(TARGETS, {"cluster": "west", "profile": "micro"})
    original = Placement.objects.get(cluster__code="west")
    # When assigning another profile on west
    response = operator.patch(
        TARGETS + "west/", {"profile": "large", "namespace": "other", "cluster": "east"}
    )
    # Then only west changes and its namespace stays fixed
    assert west.status_code == 201
    assert west.json()["profile"] == "micro"
    assert response.status_code == 200
    assert response.json() == {**west.json(), "profile": "large"}
    assert [p["profile"] for p in operator.get(TARGETS).json()["results"]] == ["small", "large"]
    assert Placement.objects.get(pk=original.pk).updated_at > original.updated_at


def test_invalid_profile(operator: APIClient) -> None:
    # Given an existing placement
    env = EnvironmentFactory.create(application__code="pay")
    PlacementFactory.create(environment=env, cluster__code="east")
    ClusterFactory.create(code="west")
    # When assigning an unknown profile
    create = operator.post(TARGETS, {"cluster": "west", "profile": "missing"})
    change = operator.patch(TARGETS + "east/", {"profile": "missing"})
    # Then no allocation changes
    assert create.status_code == change.status_code == 404
    assert create.json() == change.json() == {"profile": ["Unknown resource profile."]}
    assert Placement.objects.get().profile_id == "small"
    assert operator.patch(TARGETS + "west/", {"profile": "small"}).status_code == 404
    missing = operator.patch(TARGETS + "east/", {})
    assert missing.status_code == 400
    assert missing.json() == {"profile": ["This field is required."]}


def test_profile_change_permissions(
    app: Application, api_client: APIClient, auth_client: APIClient, token_client: TokenClient
) -> None:
    # Given a team maintainer without cluster privileges
    PlacementFactory.create(environment__application=app, cluster__code="east")
    url = TARGETS + "east/"
    # When changing a quota
    response = auth_client.patch(url, {"profile": "large"})
    # Then operator rights and write scope are required
    assert response.status_code == 403
    assert response.json() == {"detail": "Only cluster managers can access clusters."}
    assert api_client.patch(url).status_code == 401
    assert token_client("registry:read").patch(url).status_code == 403


@pytest.mark.parametrize(
    ("enabled", "status", "message"),
    [
        (False, ApplicationStatus.APPROVED, {"cluster": ["This cluster is disabled."]}),
        (True, ApplicationStatus.SUSPENDED, {"detail": "The application must be approved."}),
    ],
)
def test_blocked_reassignment(
    operator: APIClient, enabled: bool, status: ApplicationStatus, message: dict[str, object]
) -> None:
    # Given a blocked placement
    PlacementFactory.create(
        environment__application__code="pay",
        environment__application__status=status,
        cluster__code="east",
        cluster__enabled=enabled,
    )
    # When changing its profile
    response = operator.patch(TARGETS + "east/", {"profile": "large"})
    # Then its previous profile is preserved
    assert response.status_code == 409
    assert response.json() == message
    assert Placement.objects.get().profile_id == "small"
