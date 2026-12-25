import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext

from core.exceptions import ConflictError, ServiceError
from deployments.services import create_revision
from registry.models import ApplicationStatus
from tests.deployments.factories import config
from tests.registry.factories import ApplicationFactory
from users.models import User


def test_locked_numbering(user: User) -> None:
    user.is_superuser = True
    app = ApplicationFactory.create(status=ApplicationStatus.APPROVED)
    with CaptureQueriesContext(connection) as queries:
        revision = create_revision(application=app, actor=user, config=config())
    assert revision.number == 1
    sql = [q["sql"] for q in queries]
    assert any("registry_application" in q and "FOR UPDATE" in q for q in sql)
    assert revision.created_by == user


def test_status_reloaded(user: User) -> None:
    user.is_superuser = True
    app = ApplicationFactory.create(status=ApplicationStatus.SUSPENDED)
    app.status = ApplicationStatus.APPROVED
    with pytest.raises(ConflictError, match="The application must be approved"):
        create_revision(application=app, actor=user, config=config())


def test_non_object(user: User) -> None:
    user.is_superuser = True
    app = ApplicationFactory.create(status=ApplicationStatus.APPROVED)
    with pytest.raises(ServiceError) as caught:
        create_revision(application=app, actor=user, config=[])
    assert (
        caught.value.message
        == "config: Input should be a valid dictionary or instance of ApplicationConfig"
    )
    assert caught.value.field == "config"
