"""Project-level checks that don't belong to any one app."""

import pytest
from django.db import connection
from django.urls import reverse
from rest_framework.test import APIClient


def test_openapi_schema_generates(api_client: APIClient) -> None:
    response = api_client.get(reverse("schema"))

    assert response.status_code == 200
    assert response.data["openapi"].startswith("3.")
    assert "/api/health/" in response.data["paths"]


@pytest.mark.django_db
def test_database_is_reachable() -> None:
    with connection.cursor() as cursor:
        cursor.execute("SELECT 1")
        assert cursor.fetchone() == (1,)
