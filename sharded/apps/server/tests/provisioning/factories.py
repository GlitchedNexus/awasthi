import factory

from provisioning.models import Namespace
from tests.environments.factories import PlacementFactory


class NamespaceFactory(factory.django.DjangoModelFactory[Namespace]):
    class Meta:
        model = Namespace

    placement = factory.SubFactory(PlacementFactory)
