from unittest.mock import patch

import pytest
from django.core.exceptions import PermissionDenied

from clusters.services import check_cluster, register_cluster, update_cluster
from tests.clusters.factories import ClusterFactory
from users.models import User


def test_services_require_permission(user: User) -> None:
    cluster = ClusterFactory.create()
    with pytest.raises(PermissionDenied, match="Only cluster managers"):
        register_cluster(actor=user, code="local", provider="minikube", name="Local")
    with pytest.raises(PermissionDenied, match="Only cluster managers"):
        update_cluster(actor=user, cluster=cluster, name="Local")
    with pytest.raises(PermissionDenied, match="Only cluster managers"):
        check_cluster(actor=user, cluster=cluster)


def test_concurrent_changes(user: User) -> None:
    user.is_superuser = True
    cluster = ClusterFactory.create()
    stale = type(cluster).objects.get(pk=cluster.pk)
    update_cluster(actor=user, cluster=cluster, enabled=False)
    with patch("integrations.kubernetes.is_ready", return_value=True):
        check_cluster(actor=user, cluster=stale)
    update_cluster(actor=user, cluster=cluster, region="west")
    cluster.refresh_from_db()
    assert cluster.enabled is False
    assert cluster.health == "ready"
    assert cluster.region == "west"


def test_defaults_and_partial_update(user: User) -> None:
    user.is_superuser = True
    cluster = register_cluster(actor=user, code="test", name="Development", provider="k3s")
    assert cluster.enabled is True
    assert cluster.region == ""
    assert cluster.provider == "k3s"
    previous = cluster.updated_at
    update_cluster(actor=user, cluster=cluster, name="Renamed")
    cluster.refresh_from_db()
    assert cluster.updated_at > previous
    assert cluster.name == "Renamed"
    assert cluster.enabled is True
    assert cluster.region == ""
    previous = cluster.updated_at
    with patch("integrations.kubernetes.is_ready", return_value=False):
        check_cluster(actor=user, cluster=cluster)
    cluster.refresh_from_db()
    assert cluster.updated_at > previous
