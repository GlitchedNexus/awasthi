from unittest.mock import patch

import pytest
from django.contrib.auth.models import Permission
from rest_framework.test import APIClient

from clusters.models import Cluster
from tests.clusters.factories import ClusterFactory
from tests.conftest import TokenClient, api_datetime
from users.models import User

pytestmark = pytest.mark.django_db
ROOT = "/api/v1/clusters/"
DETAIL = ROOT + "minikube/"
CHECK = DETAIL + "check/"
DATA = {"code": "minikube", "name": "Local", "provider": "minikube"}
ENDPOINTS = [("get", ROOT), ("post", ROOT), ("get", DETAIL), ("patch", DETAIL), ("post", CHECK)]


@pytest.fixture
def manager(user: User, token_client: TokenClient) -> APIClient:
    user.user_permissions.add(Permission.objects.get(codename="manage_clusters"))
    return token_client("registry:read registry:write")


@pytest.mark.parametrize(("method", "url"), ENDPOINTS)
def test_access(
    api_client: APIClient, auth_client: APIClient, token_client: TokenClient, method: str, url: str
) -> None:
    # Given a registered cluster
    ClusterFactory.create(code="minikube")
    # When anonymous, ordinary and incorrectly scoped callers request it
    anonymous = getattr(api_client, method)(url)
    ordinary = getattr(auth_client, method)(url)
    scope = {"get": "registry:write", "post": "registry:read", "patch": "registry:read"}[method]
    denied = getattr(token_client(scope), method)(url)
    # Then both scope and operator permission are required
    assert anonymous.status_code == 401
    assert ordinary.status_code == 403
    assert ordinary.json() == {"detail": "Only cluster managers can access clusters."}
    assert denied.status_code == 403
    assert "scope" in denied.json()["detail"]


def test_register(manager: APIClient) -> None:
    # Given a fresh context
    # When registering it
    response = manager.post(ROOT, DATA)
    # Then it starts enabled with no health observation
    cluster = Cluster.objects.get()
    assert str(cluster) == "minikube"
    assert response.status_code == 201
    assert response.json() == {
        **DATA,
        "region": "",
        "enabled": True,
        "health": "unknown",
        "checked_at": None,
        "created_at": api_datetime(cluster.created_at),
        "updated_at": api_datetime(cluster.updated_at),
    }
    assert manager.get(DETAIL).json() == response.json()
    assert manager.get(ROOT).json()["results"] == [response.json()]


def test_multiple_clusters(manager: APIClient) -> None:
    # Given an existing cluster
    ClusterFactory.create(code="west")
    # When registering a disabled target
    response = manager.post(ROOT, {**DATA, "region": "local", "enabled": False})
    # Then they are independently addressable
    assert response.status_code == 201
    assert response.json()["enabled"] is False
    assert response.json()["region"] == "local"
    assert [c["code"] for c in manager.get(ROOT).json()["results"]] == ["minikube", "west"]


def test_duplicate(manager: APIClient) -> None:
    # Given a registered context
    ClusterFactory.create(code="minikube")
    # When registering it again
    response = manager.post(ROOT, DATA)
    # Then the existing target stays intact
    assert response.status_code == 409
    assert response.json() == {"code": ["A cluster with this code already exists."]}
    assert Cluster.objects.get().name == "Development"


@pytest.mark.parametrize("field", ["code", "provider", "name"])
def test_invalid(manager: APIClient, field: str) -> None:
    # Given invalid registration data
    data = {**DATA, field: ""}
    # When submitting
    response = manager.post(ROOT, data)
    # Then nothing is saved
    assert response.status_code == 400
    assert response.json() == {field: ["This field may not be blank."]}
    assert not Cluster.objects.exists()


def test_update(manager: APIClient) -> None:
    # Given an enabled cluster
    cluster = ClusterFactory.create(code="minikube")
    # When updating metadata and attempting to redirect the context
    changes = {"name": "Local", "region": "east", "enabled": False}
    response = manager.patch(
        DETAIL, {**changes, "code": "other", "provider": "other", "health": "ready"}
    )
    # Then only editable fields change
    cluster.refresh_from_db()
    assert response.status_code == 200
    assert response.json() == {
        **DATA,
        **changes,
        "health": "unknown",
        "checked_at": None,
        "created_at": api_datetime(cluster.created_at),
        "updated_at": api_datetime(cluster.updated_at),
    }
    assert manager.get(DETAIL).json() == response.json()
    assert manager.patch(DETAIL, {"name": ""}).status_code == 400


@pytest.mark.parametrize(("ready", "health"), [(True, "ready"), (False, "failed")])
def test_probe(manager: APIClient, ready: bool, health: str) -> None:
    # Given a context with a known readiness result
    cluster = ClusterFactory.create(code="minikube")
    with patch("integrations.kubernetes.is_ready", return_value=ready) as probe:
        # When probing it
        response = manager.post(CHECK)
    # Then the latest observation persists
    probe.assert_called_once_with("minikube")
    cluster.refresh_from_db()
    assert response.status_code == 200
    assert response.json()["health"] == health
    assert cluster.checked_at is not None
    assert response.json()["checked_at"] == api_datetime(cluster.checked_at)
    assert manager.get(DETAIL).json() == response.json()


@pytest.mark.parametrize(("method", "url"), ENDPOINTS[2:])
def test_missing(manager: APIClient, method: str, url: str) -> None:
    # Given no matching registration
    # When addressing the unknown code
    response = getattr(manager, method)(url)
    # Then the request fails
    assert response.status_code == 404
