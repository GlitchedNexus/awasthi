"""Project-level checks that don't belong to any one app."""

import os
import re
from collections.abc import Iterator

import pgtrigger
import pytest
from django.db import connection
from django.urls import URLPattern, URLResolver, get_resolver, reverse
from rest_framework.settings import api_settings
from rest_framework.test import APIClient
from rest_framework.views import APIView


def test_openapi_schema_generates(api_client: APIClient) -> None:
    response = api_client.get(reverse("schema"))

    assert response.status_code == 200
    assert response.data["openapi"].startswith("3.")
    assert {"/api/health/", "/api/v1/users/me/"} <= set(response.data["paths"])
    # Each operation names the scope its token needs.
    assert response.data["paths"]["/api/v1/users/me/"]["get"]["security"] == [
        {"oauth2": ["registry:read"]}
    ]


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


@pytest.mark.django_db
def test_database_triggers_match_the_code() -> None:
    # Every trigger declared on a model (constraints-like rules and history)
    # is installed, and as defined: "OUTDATED" means the code changed
    # without a migration, "UNINSTALLED" that it was never migrated.
    statuses = {
        f"{model._meta.label}:{trigger.name}": trigger.get_installation_status(model)[0]
        for model, trigger in pgtrigger.registered()
    }

    assert {name for name, status in statuses.items() if status != "INSTALLED"} == set()
    # 15 tracked models x (3 tracking + 2 append-only) + 2 registry + 2 approvals + 1 cluster + 2 environment + 1 provisioning + 1 profile + 2 revision rules.
    assert len(statuses) == 86


def _api_views(
    patterns: list[URLPattern | URLResolver], prefix: str = ""
) -> Iterator[tuple[str, type[APIView]]]:
    """Every DRF view under /api/v1/, with its route."""
    for pattern in patterns:
        route = prefix + str(pattern.pattern)
        if isinstance(pattern, URLResolver):
            yield from _api_views(pattern.url_patterns, route)
        elif route.startswith("api/v1/") and hasattr(pattern.callback, "cls"):
            yield route, pattern.callback.cls


API_VIEWS = sorted(_api_views(get_resolver().url_patterns), key=lambda item: item[0])


def test_there_are_api_views_to_check() -> None:
    assert len(API_VIEWS) > 0


@pytest.mark.parametrize(("route", "view"), API_VIEWS)
def test_every_api_view_checks_token_scopes(route: str, view: type[APIView]) -> None:
    # A view that sets permission_classes replaces the defaults: it must keep
    # both, e.g. [*api_settings.DEFAULT_PERMISSION_CLASSES, IsReviewer].
    assert set(api_settings.DEFAULT_PERMISSION_CLASSES) <= set(view.permission_classes), route
