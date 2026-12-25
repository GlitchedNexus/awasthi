from typing import Any

import factory

from deployments.models import ConfigRevision, Deployment
from registry.models import ApplicationStatus
from tests.environments.factories import PlacementFactory
from tests.registry.factories import ApplicationFactory
from tests.users.factories import UserFactory


def config() -> dict[str, Any]:
    return {
        "apiVersion": "sharded.io/v1alpha1",
        "kind": "ApplicationConfig",
        "workloads": {
            "jobs": {
                "type": "worker",
                "image": "example/jobs:1",
                "limits": {"cpu_millicores": 250, "memory_mib": 128},
                "replicas": 1,
                "command": [],
                "ports": [],
                "env": {},
                "secrets": {},
            }
        },
    }


class ConfigRevisionFactory(factory.django.DjangoModelFactory[ConfigRevision]):
    class Meta:
        model = ConfigRevision

    application = factory.SubFactory(ApplicationFactory, status=ApplicationStatus.APPROVED)
    number = 1
    config = factory.LazyFunction(config)
    created_by = factory.SubFactory(UserFactory)


class DeploymentFactory(factory.django.DjangoModelFactory[Deployment]):
    class Meta:
        model = Deployment

    placement = factory.SubFactory(PlacementFactory)
    revision = factory.SubFactory(
        ConfigRevisionFactory,
        application=factory.SelfAttribute("..placement.environment.application"),
    )
    requested_by = factory.SubFactory(UserFactory)
