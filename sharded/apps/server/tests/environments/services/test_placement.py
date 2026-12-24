from django.db import connection
from django.test.utils import CaptureQueriesContext

from environments.services import create_placement
from tests.clusters.factories import ClusterFactory
from tests.environments.factories import EnvironmentFactory
from users.models import User


def test_lock_order(user: User) -> None:
    user.is_superuser = True
    env = EnvironmentFactory.create()
    cluster = ClusterFactory.create()
    with CaptureQueriesContext(connection) as queries:
        create_placement(environment=env, cluster_code=cluster.code, actor=user)
    locks = [q["sql"] for q in queries if "FOR UPDATE" in q["sql"]]
    assert len(locks) == 2
    assert "registry_application" in locks[0]
    assert "clusters_cluster" in locks[1]
