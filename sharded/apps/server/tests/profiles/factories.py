import factory

from profiles.models import ResourceProfile


class ResourceProfileFactory(factory.django.DjangoModelFactory[ResourceProfile]):
    class Meta:
        model = ResourceProfile

    code = factory.Sequence(lambda n: f"custom-{n}")
    max_pods = 3
    cpu_millicores = 750
    memory_mib = 512
