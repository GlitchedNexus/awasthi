"""Versioned input for one application. Store normalized snapshots, never cluster state."""

from typing import Annotated, Literal, Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

from core.validators import DNS_LABEL_MAX_LENGTH, DNS_LABEL_PATTERN

Label = Annotated[str, Field(pattern=DNS_LABEL_PATTERN, max_length=DNS_LABEL_MAX_LENGTH)]
Variable = Annotated[str, Field(pattern=r"^[A-Za-z_][A-Za-z0-9_]*$")]
Text = Annotated[str, Field(pattern=r"^[^\x00]*$")]
# Repository path, optionally preceded by a registry with a port. Require an
# explicit tag or sha256 digest, and exclude URLs and embedded credentials.
_COMPONENT = r"[a-z0-9]+(?:(?:[._]|__|-+)[a-z0-9]+)*"
_IMAGE = rf"^(?:{_COMPONENT}(?::[0-9]{{1,5}})?/)?(?:{_COMPONENT}/)*{_COMPONENT}(?::[A-Za-z0-9_][A-Za-z0-9_.-]{{0,127}}|@sha256:[a-f0-9]{{64}})$"


class Spec(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class Resources(Spec):
    cpu_millicores: int = Field(gt=0, le=2147483647)
    memory_mib: int = Field(gt=0, le=2147483647)


class Port(Spec):
    name: str = Field(pattern=r"^[a-z][a-z0-9]*(-[a-z0-9]+)*$", max_length=15)
    containerPort: int = Field(ge=1, le=65535)


class SecretReference(Spec):
    secretRef: Label
    key: str = Field(pattern=r"^[A-Za-z0-9_][A-Za-z0-9._-]*$", max_length=253)


class Workload(Spec):
    type: Literal["web", "worker"]
    image: str = Field(pattern=_IMAGE, max_length=512)
    replicas: int = Field(default=1, ge=0, le=2147483647)
    limits: Resources
    command: list[Text] = Field(default_factory=list)
    ports: list[Port] = Field(default_factory=list)
    env: dict[Variable, Text] = Field(default_factory=dict)
    secrets: dict[Variable, SecretReference] = Field(default_factory=dict)

    @model_validator(mode="after")
    def check_workload(self) -> Self:
        if self.type == "web" and not self.ports:
            raise ValueError("Web workloads need a port.")
        if len({port.name for port in self.ports}) != len(self.ports):
            raise ValueError("Port names must be unique.")
        if len({port.containerPort for port in self.ports}) != len(self.ports):
            raise ValueError("Port numbers must be unique.")
        if self.env.keys() & self.secrets.keys():
            raise ValueError("A variable cannot have both a value and a secret reference.")
        return self


class ApplicationConfig(Spec):
    apiVersion: Literal["sharded.io/v1alpha1"]
    kind: Literal["ApplicationConfig"]
    workloads: dict[Label, Workload] = Field(min_length=1)
