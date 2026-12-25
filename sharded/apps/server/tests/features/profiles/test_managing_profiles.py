import pytest
from django.contrib.auth.models import Permission
from rest_framework.test import APIClient

from profiles.models import ResourceProfile
from tests.conftest import TokenClient, api_datetime
from users.models import User

pytestmark = pytest.mark.django_db
ROOT = "/api/v1/resource-profiles/"
DETAIL = ROOT + "micro/"
DATA = {"code": "tiny", "max_pods": 2, "cpu_millicores": 250, "memory_mib": 128}


@pytest.fixture
def operator(user: User, token_client: TokenClient) -> APIClient:
    user.user_permissions.add(Permission.objects.get(codename="manage_clusters"))
    return token_client("registry:read registry:write")


def test_presets(token_client: TokenClient) -> None:
    # Given a signed-in reader
    client = token_client("registry:read")
    # When browsing the initial catalog
    response = client.get(ROOT)
    # Then every seeded quota is available
    assert response.status_code == 200
    assert [
        (p["code"], p["max_pods"], p["cpu_millicores"], p["memory_mib"])
        for p in response.json()["results"]
    ] == [
        ("micro", 5, 1000, 1024),
        ("small", 10, 2000, 2048),
        ("medium", 25, 4000, 8192),
        ("large", 50, 8000, 16384),
    ]
    assert client.get(DETAIL).json() == response.json()["results"][0]
    assert client.get(ROOT + "missing/").status_code == 404


@pytest.mark.parametrize(
    ("method", "url", "scope"),
    [
        ("get", ROOT, "registry:write"),
        ("post", ROOT, "registry:read"),
        ("get", DETAIL, "registry:write"),
        ("patch", DETAIL, "registry:read"),
    ],
)
def test_scopes(
    api_client: APIClient, token_client: TokenClient, method: str, url: str, scope: str
) -> None:
    # Given no credentials or a token with the wrong scope
    # When accessing the catalog
    anonymous = getattr(api_client, method)(url)
    limited = getattr(token_client(scope), method)(url)
    # Then both requests fail
    assert anonymous.status_code == 401
    assert limited.status_code == 403
    assert "scope" in limited.json()["detail"]


def test_ordinary_user(auth_client: APIClient) -> None:
    # Given no cluster management permission
    # When attempting either write
    create = auth_client.post(ROOT, DATA)
    change = auth_client.patch(DETAIL, {"max_pods": 4})
    # Then no profile changes
    assert create.status_code == change.status_code == 403
    assert (
        create.json() == change.json() == {"detail": "Only cluster managers can access clusters."}
    )


def test_create(operator: APIClient) -> None:
    # Given a new custom quota
    # When registering it
    response = operator.post(ROOT, DATA)
    # Then a second registration conflicts
    profile = ResourceProfile.objects.get(pk="tiny")
    assert response.status_code == 201
    assert response.json() == {
        **DATA,
        "created_at": api_datetime(profile.created_at),
        "updated_at": api_datetime(profile.updated_at),
    }
    duplicate = operator.post(ROOT, DATA)
    assert duplicate.status_code == 409
    assert duplicate.json() == {"code": ["A profile with this code already exists."]}


@pytest.mark.parametrize("field", ["max_pods", "cpu_millicores", "memory_mib"])
def test_invalid(operator: APIClient, field: str) -> None:
    # Given an invalid limit
    # When creating or editing
    create = operator.post(ROOT, {**DATA, field: 0})
    patch = operator.patch(DETAIL, {field: -1})
    # Then validation identifies the field
    assert create.status_code == patch.status_code == 400
    assert (
        create.json()
        == patch.json()
        == {field: ["Ensure this value is greater than or equal to 1."]}
    )


def test_change(operator: APIClient) -> None:
    # Given the original micro quota
    old = operator.get(DETAIL).json()
    # When changing all limits and attempting to rename it
    response = operator.patch(DETAIL, DATA)
    # Then the code stays stable and changes persist
    profile = ResourceProfile.objects.get(pk="micro")
    assert response.status_code == 200
    assert response.json() == {
        **DATA,
        "code": "micro",
        "created_at": old["created_at"],
        "updated_at": api_datetime(profile.updated_at),
    }
    assert response.json()["updated_at"] != old["updated_at"]
    assert operator.get(DETAIL).json() == response.json()
    assert operator.patch(ROOT + "missing/", DATA).status_code == 404
    assert operator.post(ROOT, {**DATA, "code": "Invalid"}).status_code == 400
