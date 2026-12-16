"""Project-wide fixtures and hooks.

Unit tests mirror the source tree: ``<app>/<path>/<module>.py`` is tested in
``tests/<app>/<path>/test_<module>.py``. Feature tests live in
``tests/features/<feature>/`` and go through the HTTP API only. See README.md,
"Tests", for the full conventions (fixtures, factories, database).
"""

from collections.abc import Callable
from datetime import datetime
from pathlib import Path

import pytest
from rest_framework.test import APIClient

from tests.users.factories import OAuthClientFactory, UserFactory, issue_token
from users.models import User

# token_client(scope) -> a client sending a bearer token with that scope.
TokenClient = Callable[[str], APIClient]

FEATURES_DIR = Path(__file__).parent / "features"


def api_datetime(value: datetime) -> str:
    """``value`` as the API writes it (ISO 8601, UTC as "Z"), to compare response bodies."""
    return value.isoformat().replace("+00:00", "Z")


def pytest_collection_modifyitems(items: list[pytest.Item]) -> None:
    """Mark every test under ``tests/features/`` as ``feature``."""
    for item in items:
        if item.path.is_relative_to(FEATURES_DIR):
            item.add_marker(pytest.mark.feature)


@pytest.fixture
def api_client() -> APIClient:
    """Unauthenticated DRF test client."""
    return APIClient()


@pytest.fixture
def user(db: None) -> User:
    """A saved, ordinary user."""
    return UserFactory.create()


@pytest.fixture
def auth_client(user: User) -> APIClient:
    """DRF test client authenticated as ``user``.

    Endpoints require authentication by default, so most API tests want this.
    """
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.fixture
def token_client(user: User) -> TokenClient:
    """Makes DRF test clients that send a real bearer token for ``user``.

    Pass a space-separated scope, e.g. ``token_client("registry:read")``. Use
    it to test authentication and scopes;
    ``auth_client`` (no token, so no scope limits) suits everything else.
    """

    def make(scope: str) -> APIClient:
        token = issue_token(user=user, scope=scope, application=OAuthClientFactory.create())
        client = APIClient()
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        return client

    return make
