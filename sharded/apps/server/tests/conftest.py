"""Project-wide fixtures.

``tests/`` mirrors the source tree: ``<app>/<path>/<module>.py`` is tested in
``tests/<app>/<path>/test_<module>.py``. See README.md, "Tests", for the full
conventions (fixtures, factories, database).
"""

import pytest
from rest_framework.test import APIClient

from tests.users.factories import UserFactory
from users.models import User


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
