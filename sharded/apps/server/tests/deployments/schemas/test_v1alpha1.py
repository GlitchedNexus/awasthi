from typing import Any

import pytest
from pydantic import ValidationError

from deployments.schemas import ApplicationConfig
from tests.deployments.factories import config

HTTP = {"name": "http", "containerPort": 8000}
REF = {"secretRef": "database", "key": "url"}


@pytest.mark.parametrize(
    ("changes", "message"),
    [
        ({"type": "web"}, "Web workloads need a port."),
        ({"ports": [HTTP, {**HTTP, "containerPort": 9000}]}, "Port names must be unique."),
        ({"ports": [HTTP, {**HTTP, "name": "other"}]}, "Port numbers must be unique."),
        (
            {"env": {"DB": "value"}, "secrets": {"DB": REF}},
            "A variable cannot have both a value and a secret reference.",
        ),
    ],
)
def test_workload_rules(changes: dict[str, Any], message: str) -> None:
    spec = config()
    spec["workloads"]["jobs"].update(changes)
    with pytest.raises(ValidationError) as caught:
        ApplicationConfig.model_validate(spec)
    assert caught.value.errors()[0]["msg"] == "Value error, " + message


@pytest.mark.parametrize(
    "changes",
    [
        {"type": "cron"},
        {"image": "https://example/api:1"},
        {"image": "user:pass@host/app:2"},
        {"image": "no-tag"},
        {"image": "registry/app@sha256:abcd"},
        {"replicas": -1},
        {"replicas": "2"},
        {"replicas": True},
        {"limits": {"cpu_millicores": 0, "memory_mib": 12}},
        {"limits": {"cpu_millicores": 10, "memory_mib": -1}},
        {"ports": [{"name": "invalid port", "containerPort": 1}]},
        {"ports": [{"name": "http", "containerPort": 65536}]},
        {"ports": [{"name": "http", "containerPort": 0}]},
        {"command": ["bad\x00value"]},
        {"env": {"bad-name": "value"}},
        {"secrets": {"DB": "inline"}},
        {"secrets": {"DB": {**REF, "value": "inline"}}},
        {"secrets": {"DB": {"secretRef": "db"}}},
        {"privileged": True},
    ],
)
def test_invalid_workload(changes: dict[str, Any]) -> None:
    spec = config()
    spec["workloads"]["jobs"].update(changes)
    with pytest.raises(ValidationError) as caught:
        ApplicationConfig.model_validate(spec)
    assert caught.value.errors()[0]["loc"][:2] == ("workloads", "jobs")


@pytest.mark.parametrize(
    "changes",
    [
        {"apiVersion": "v2"},
        {"kind": "Pod"},
        {"workloads": {}},
        {"workloads": {"Invalid": config()["workloads"]["jobs"]}},
        {"workloads": {"a" * 64: config()["workloads"]["jobs"]}},
        {"namespace": "kube-system"},
    ],
)
def test_invalid_spec(changes: dict[str, Any]) -> None:
    with pytest.raises(ValidationError) as caught:
        ApplicationConfig.model_validate({**config(), **changes})
    assert caught.value.errors()[0]["loc"][0] in changes
