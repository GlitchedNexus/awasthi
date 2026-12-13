"""Project-wide fixtures and hooks.

Unit tests mirror the source tree: ``<app>/<path>/<module>.py`` is tested in
``tests/<app>/<path>/test_<module>.py``. Feature tests live in
``tests/features/<feature>/`` and go through the HTTP API only. See README.md,
"Tests", for the full conventions (fixtures, factories, database).
"""

from pathlib import Path

import pytest
from rest_framework.test import APIClient

from tests.users.factories import UserFactory
from users.models import User

FEATURES_DIR = Path(__file__).parent / "features"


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
