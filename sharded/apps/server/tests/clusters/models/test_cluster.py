from typing import Any

import pytest
from django.db import DatabaseError, IntegrityError, transaction

from clusters.models import Cluster
from tests.clusters.factories import ClusterFactory

pytestmark = pytest.mark.django_db


@pytest.mark.parametrize(
    ("data", "rule"),
    [
        ({"code": "Production"}, "code_format"),
        ({"code": "local"}, "code_unique"),
        ({"provider": "INVALID"}, "provider_format"),
        ({"name": ""}, "name_not_empty"),
        ({"health": "ready"}, "health_valid"),
        ({"health": "bad"}, "health_valid"),
    ],
)
def test_constraints(data: dict[str, Any], rule: str) -> None:
    ClusterFactory.create(code="local")
    with pytest.raises(IntegrityError, match="clusters_cluster_" + rule), transaction.atomic():
        ClusterFactory.create(**data)


def test_context_is_fixed() -> None:
    cluster = ClusterFactory.create()
    with (
        pytest.raises(DatabaseError, match="clusters_cluster_code_immutable"),
        transaction.atomic(),
    ):
        Cluster.objects.filter(pk=cluster.pk).update(code="other")
