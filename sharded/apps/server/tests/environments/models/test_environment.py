import pytest
from django.db import DatabaseError, IntegrityError, transaction

from environments.models import Environment
from tests.environments.factories import EnvironmentFactory
from tests.registry.factories import ApplicationFactory

pytestmark = pytest.mark.django_db


def test_code_per_application() -> None:
    env = EnvironmentFactory.create()
    with (
        pytest.raises(IntegrityError, match="environments_environment_app_code_unique"),
        transaction.atomic(),
    ):
        EnvironmentFactory.create(application=env.application)


def test_dns_label() -> None:
    with (
        pytest.raises(IntegrityError, match="environments_environment_code_format"),
        transaction.atomic(),
    ):
        EnvironmentFactory.create(code="Invalid")


def test_fixed_code() -> None:
    env = EnvironmentFactory.create()
    with (
        pytest.raises(DatabaseError, match="environments_environment_identity"),
        transaction.atomic(),
    ):
        Environment.objects.filter(pk=env.pk).update(code="prod")


def test_fixed_owner() -> None:
    env = EnvironmentFactory.create()
    other = ApplicationFactory.create()
    with (
        pytest.raises(DatabaseError, match="environments_environment_identity"),
        transaction.atomic(),
    ):
        Environment.objects.filter(pk=env.pk).update(application=other)


def test_longest_name() -> None:
    env = EnvironmentFactory.create(application__code="a" * 50, code="b" * 12)
    assert str(env) == "a" * 50 + "-" + "b" * 12
    assert len(env.namespace) == 63
