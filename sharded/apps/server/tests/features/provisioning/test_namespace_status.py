import pytest
from pytest_django import DjangoAssertNumQueries
from rest_framework.test import APIClient

from provisioning.models import NamespaceStatus
from tests.conftest import TokenClient, api_datetime
from tests.environments.factories import PlacementFactory
from tests.provisioning.factories import NamespaceFactory
from users.models import User

pytestmark = pytest.mark.django_db
URL = "/api/v1/provisioning/namespaces/"


def test_status(
    user: User, auth_client: APIClient, django_assert_num_queries: DjangoAssertNumQueries
) -> None:
    # Given two visible placements and one outside the team
    placement = PlacementFactory.create(
        environment__application__technical_contact=user,
        environment__application__code="pay",
        cluster__code="east",
    )
    ready = NamespaceFactory.create(
        placement__environment=placement.environment,
        placement__cluster__code="west",
        status=NamespaceStatus.READY,
    )
    NamespaceFactory.create()
    # When viewing all reservations
    with django_assert_num_queries(4):
        response = auth_client.get(URL)
    # Then unprocessed reservations appear alongside observations, without private markers
    assert response.status_code == 200
    assert response.json() == {
        "count": 2,
        "previous": None,
        "next": None,
        "results": [
            {
                "application": "pay",
                "environment": "dev",
                "cluster": "east",
                "namespace": "pay-dev",
                "status": "pending",
                "checked_at": None,
            },
            {
                "application": "pay",
                "environment": "dev",
                "cluster": "west",
                "namespace": "pay-dev",
                "status": "ready",
                "checked_at": api_datetime(ready.updated_at),
            },
        ],
    }


def test_read_only(api_client: APIClient, token_client: TokenClient) -> None:
    # Given a caller outside the owning team
    PlacementFactory.create()
    # When requesting status
    response = token_client("registry:read").get(URL)
    # Then no records leak and only authenticated reads are allowed
    assert response.json()["results"] == []
    assert api_client.get(URL).status_code == 401
    assert token_client("registry:write").get(URL).status_code == 403
    assert token_client("registry:write").post(URL).status_code == 405
