"""Project-level checks that don't belong to any one app."""

import os
import re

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


@pytest.mark.django_db
def test_tests_use_the_fixed_test_database() -> None:
    # "_gwN": pytest-xdist workers each get their own copy. A "test_test_" name
    # means the TEST NAME setting in config/settings/test.py is missing.
    database = re.escape(os.environ.get("POSTGRES_DB", "sharded"))

    assert re.fullmatch(rf"test_{database}(_gw\d+)?", connection.settings_dict["NAME"])
