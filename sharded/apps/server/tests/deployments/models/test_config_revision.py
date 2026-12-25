import pytest
from django.db import IntegrityError, transaction

from deployments.models import ConfigRevision
from tests.deployments.factories import ConfigRevisionFactory, config

pytestmark = pytest.mark.django_db


def test_append_only() -> None:
    revision = ConfigRevisionFactory.create(application__code="pay")
    assert str(revision) == "pay v1"
    with (
        pytest.raises(IntegrityError, match="deployments_configrevision_no_update"),
        transaction.atomic(),
    ):
        ConfigRevision.objects.update(number=2)
    with (
        pytest.raises(IntegrityError, match="deployments_configrevision_no_delete"),
        transaction.atomic(),
    ):
        ConfigRevision.objects.all().delete()
    assert ConfigRevision.objects.get().number == 1


def test_unique_positive_per_application() -> None:
    revision = ConfigRevisionFactory.create()
    with (
        pytest.raises(IntegrityError, match="deployments_configrevision_number_unique"),
        transaction.atomic(),
    ):
        ConfigRevisionFactory.create(application=revision.application)
    with (
        pytest.raises(IntegrityError, match="deployments_configrevision_number_positive"),
        transaction.atomic(),
    ):
        ConfigRevisionFactory.create(number=0)


@pytest.mark.parametrize(
    "invalid",
    [
        ["apiVersion", "kind", "workloads"],
        {},
        {"workloads": {"jobs": {}}},
        {**config(), "workloads": {}},
        {**config(), "workloads": []},
        {**config(), "workloads": None},
    ],
)
def test_config_shape(invalid: object) -> None:
    with (
        pytest.raises(IntegrityError, match="deployments_configrevision_config_shape"),
        transaction.atomic(),
    ):
        ConfigRevisionFactory.create(config=invalid)
