import factory

from environments.models import Environment, Placement
from registry.models import ApplicationStatus
from tests.clusters.factories import ClusterFactory
from tests.registry.factories import ApplicationFactory


class EnvironmentFactory(factory.django.DjangoModelFactory[Environment]):
    class Meta:
        model = Environment

    application = factory.SubFactory(ApplicationFactory, status=ApplicationStatus.APPROVED)
    code = "dev"


class PlacementFactory(factory.django.DjangoModelFactory[Placement]):
    class Meta:
        model = Placement

    environment = factory.SubFactory(EnvironmentFactory)
    cluster = factory.SubFactory(ClusterFactory)
    namespace = factory.LazyAttribute(lambda obj: obj.environment.namespace)
