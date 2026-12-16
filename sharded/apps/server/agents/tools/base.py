"""What every MCP tool shares: who is calling, scopes, errors, history and pages.

The HTTP gate (``agents.gate``) authenticates each request and sets
``current_caller``; tools read it with ``caller()``. Tools are plain sync
functions over services and visibility querysets, like views; each module
lists its own as ``Tool``s in ``TOOLS``.
"""

import functools
from collections.abc import Awaitable, Callable, Mapping
from contextvars import ContextVar
from dataclasses import dataclass
from types import SimpleNamespace
from typing import Any

import pghistory
from asgiref.sync import sync_to_async
from django.core.exceptions import PermissionDenied
from django.core.paginator import EmptyPage, PageNotAnInteger, Paginator
from django.db.models import QuerySet
from mcp.server.mcpserver.exceptions import ToolError
from mcp_types import ToolAnnotations
from rest_framework.exceptions import ValidationError
from rest_framework.serializers import BaseSerializer

from core.exceptions import ServiceError
from users.models import User

# The path the MCP server is mounted at; its resource identifier is <origin>/mcp.
MCP_RESOURCE_PATH = "mcp"

# Tools return results a page at a time, like the REST API.
PAGE_SIZE = 50

ToolResult = dict[str, Any]


@dataclass(frozen=True)
class Caller:
    """The user a request acts for, and the token (and so the client) it came with."""

    user: User
    token: Any  # an untyped django-oauth-toolkit AccessToken

    def history_context(self, tool: str) -> dict[str, Any]:
        """What the change history records about a change this caller makes."""
        context: dict[str, Any] = {
            "user": self.user.pk,
            "url": f"/{MCP_RESOURCE_PATH}",
            "tool": tool,
        }
        application = self.token.application
        if application is not None:
            context |= {"client": application.name, "client_id": application.client_id}
        return context


current_caller: ContextVar[Caller | None] = ContextVar("current_caller", default=None)


def caller() -> Caller:
    """The request's caller. Only ``agents.gate`` lets requests through, and sets it."""
    signed_in = current_caller.get()
    if signed_in is None:
        # The gate refuses these first.
        raise ToolError("Not signed in.")  # pragma: no cover  # pragma: no mutate  # see above
    return signed_in


def serializer_context() -> dict[str, Any]:
    """The context the REST serializers read: who is asking."""
    return {"request": SimpleNamespace(user=caller().user)}


@dataclass(frozen=True)
class Tool:
    """A tool: a function over services and querysets, and the scope a token needs to call it.

    Its docstring is what the agent reads. The hints tell clients what to ask
    the user before calling it (MCP tool annotations): reads are safe;
    destructive changes deserve a confirmation.
    """

    function: Callable[..., ToolResult]
    scope: str
    title: str
    read_only: bool = False
    destructive: bool = False
    idempotent: bool = False

    @property
    def name(self) -> str:
        return self.function.__name__

    @property
    def annotations(self) -> ToolAnnotations:
        return ToolAnnotations(
            title=self.title,
            read_only_hint=self.read_only,
            destructive_hint=self.destructive,
            idempotent_hint=self.idempotent,
            open_world_hint=False,
        )

    def handler(self) -> Callable[..., Awaitable[ToolResult]]:
        """The async callable the SDK runs: the function, in a thread Django's ORM can use."""
        function, scope, read_only = self.function, self.scope, self.read_only

        @functools.wraps(function)
        async def run(**kwargs: Any) -> ToolResult:  # the SDK passes arguments by name
            return await sync_to_async(_call)(function, scope, read_only, kwargs)

        return run


def _call(
    function: Callable[..., ToolResult],
    scope: str,
    read_only: bool,
    kwargs: Mapping[str, Any],
) -> ToolResult:
    signed_in = caller()
    # The gate already refused the request (403); this keeps tools safe on their own.
    if not signed_in.token.allow_scopes([scope]):
        raise ToolError(f"This token doesn't have the {scope} scope.")
    try:
        if read_only:
            return function(**kwargs)
        with pghistory.context(**signed_in.history_context(function.__name__)):
            return function(**kwargs)
    except PermissionDenied as error:
        raise ToolError(str(error)) from error
    except ServiceError as error:
        raise ToolError(_field_error(error.field, error.message)) from error
    except ValidationError as error:
        raise ToolError(validation_message(error.detail)) from error


def _field_error(field_name: str | None, message: str) -> str:
    return f"{field_name}: {message}" if field_name else message


def validation_message(detail: Any) -> str:
    """A serializer's errors as one line an agent can act on: "code: ...; name: ..."."""
    if isinstance(detail, dict):
        return "; ".join(
            _field_error(None if name == "non_field_errors" else name, validation_message(errors))
            for name, errors in detail.items()
        )
    if isinstance(detail, list):
        return " ".join(validation_message(item) for item in detail)
    return str(detail)


def valid(serializer: BaseSerializer[Any]) -> dict[str, Any]:
    """The serializer's validated data, or a ``ToolError`` saying what's wrong."""
    serializer.is_valid(raise_exception=True)
    validated: dict[str, Any] = serializer.validated_data
    return validated


def page_of(
    queryset: QuerySet[Any], number: int, serializer_class: type[BaseSerializer[Any]]
) -> ToolResult:
    """One page of ``queryset`` (``PAGE_SIZE`` per page), serialized like the REST API."""
    paginator = Paginator(queryset, PAGE_SIZE)
    try:
        page = paginator.page(number)
    except (EmptyPage, PageNotAnInteger) as error:
        raise ToolError(f"page: there are {paginator.num_pages} page(s).") from error
    return {
        "count": paginator.count,
        "page": page.number,
        "pages": paginator.num_pages,
        # pragma below: every list a tool pages is annotated with what the
        # serializers would otherwise ask the context's user.
        "results": serializer_class(  # pragma: no mutate  # see above
            page.object_list, many=True, context=serializer_context()
        ).data,
    }
