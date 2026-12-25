"""One explicit SDK client and HTTP pool per cluster operation."""

import json
from collections.abc import Callable, Iterator
from contextlib import contextmanager
from typing import Any, TypedDict, Unpack

from kubernetes import client, config
from kubernetes.client.exceptions import ApiException
from urllib3.exceptions import HTTPError
from yaml import YAMLError

type Object = dict[str, Any]
_TIMEOUT = 5
_ERRORS = (
    ApiException,
    config.ConfigException,
    HTTPError,
    OSError,
    ValueError,
    TypeError,
    KeyError,
    YAMLError,
)


class _Scope(TypedDict, total=False):
    namespace: str


class _Selector(TypedDict, total=False):
    label_selector: str


class NamespaceUnavailable(Exception):
    """A trusted context or Kubernetes operation was unavailable."""


class OwnershipConflict(Exception):
    """An existing resource does not carry this placement's identity."""


class ClusterClient:
    def __init__(self, context: str, api: client.ApiClient) -> None:
        self.context = context
        self.api = api
        core = client.CoreV1Api(api)
        apps = client.AppsV1Api(api)
        network = client.NetworkingV1Api(api)
        self._reads: dict[str, Callable[..., Any]] = {
            "Namespace": core.read_namespace,
            "ResourceQuota": core.read_namespaced_resource_quota,
            "ServiceAccount": core.read_namespaced_service_account,
            "NetworkPolicy": network.read_namespaced_network_policy,
        }
        self._creates: dict[str, Callable[..., Any]] = {
            "Namespace": core.create_namespace,
            "ResourceQuota": core.create_namespaced_resource_quota,
            "ServiceAccount": core.create_namespaced_service_account,
            "NetworkPolicy": network.create_namespaced_network_policy,
            "Deployment": apps.create_namespaced_deployment,
            "Service": core.create_namespaced_service,
        }
        self._patches = {
            "ResourceQuota": core.patch_namespaced_resource_quota,
            "ServiceAccount": core.patch_namespaced_service_account,
            "NetworkPolicy": network.patch_namespaced_network_policy,
            "Deployment": apps.patch_namespaced_deployment,
            "Service": core.patch_namespaced_service,
        }
        self._lists = {
            "Deployment": apps.list_namespaced_deployment,
            "Service": core.list_namespaced_service,
            "Pod": core.list_namespaced_pod,
        }

    def ready(self) -> bool:
        # /readyz is a non-resource URL without a generated SDK method.
        request = self.api.param_serialize("GET", "/readyz", auth_settings=["BearerToken"])
        response = self.api.call_api(*request, _request_timeout=_TIMEOUT)
        body: bytes = response.read()  # type: ignore[no-untyped-call]  # SDK raw response has no return annotation.
        return response.status == 200 and body.strip() == b"ok"

    def read(self, kind: str, name: str, **scope: Unpack[_Scope]) -> bytes:
        return _request(self._reads[kind], missing_ok=True, name=name, **scope)

    def create(self, manifest: Object, **scope: Unpack[_Scope]) -> bytes:
        return _request(self._creates[manifest["kind"]], body=manifest, **scope)

    def patch(self, kind: str, name: str, namespace: str, operations: list[Object]) -> bytes:
        return _request(
            self._patches[kind],
            name=name,
            namespace=namespace,
            body=operations,
            _content_type="application/json-patch+json",
        )

    def items(
        self, namespace: str, kinds: tuple[str, ...], **filters: Unpack[_Selector]
    ) -> list[Object]:
        # Kubernetes list entries can omit kind. Bind it to the queried endpoint.
        result: list[Object] = []
        try:
            for kind in kinds:
                raw = _request(self._lists[kind], namespace=namespace, **filters)
                items = json.loads(raw)["items"]
                if not isinstance(items, list):
                    raise NamespaceUnavailable
                result.extend({**item, "kind": kind} for item in items)
        except (ValueError, KeyError, TypeError) as exc:
            raise NamespaceUnavailable from exc
        return result


def _request(operation: Callable[..., Any], *, missing_ok: bool = False, **kwargs: Any) -> bytes:
    # Preserve the wire shape for manifest comparison, including absent fields.
    try:
        data: bytes = operation(**kwargs, _request_timeout=_TIMEOUT, _preload_content=False).data
        if not data:
            raise NamespaceUnavailable
        return data
    except _ERRORS as exc:
        if missing_ok and isinstance(exc, ApiException) and exc.status == 404:
            return b""
        raise NamespaceUnavailable from exc


@contextmanager
def cluster_client(context: str) -> Iterator[ClusterClient]:
    try:
        api = config.new_client_from_config(  # type: ignore[no-untyped-call]  # SDK kubeconfig helper is untyped.
            context=context,
            persist_config=False,
            # An incomplete cluster entry must never inherit the SDK localhost default.
            client_configuration=client.Configuration(host="", retries=0),
        )
    except (*_ERRORS, AttributeError) as exc:
        raise NamespaceUnavailable from exc
    with api:
        if not api.configuration.host:
            raise NamespaceUnavailable
        yield ClusterClient(context, api)


def is_ready(context: str) -> bool:
    try:
        with cluster_client(context) as kube:
            return kube.ready()
    except (NamespaceUnavailable, *_ERRORS):
        return False
