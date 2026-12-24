import pytest

from core.exceptions import ConflictError
from environments.services import create_environment
from registry.models import ApplicationStatus
from tests.registry.factories import ApplicationFactory
from users.models import User


def test_reload_status_before_create(user: User) -> None:
    user.is_superuser = True
    app = ApplicationFactory.create(status=ApplicationStatus.SUSPENDED)
    app.status = ApplicationStatus.APPROVED
    with pytest.raises(ConflictError, match="The application must be approved"):
        create_environment(application=app, code="dev", actor=user)
