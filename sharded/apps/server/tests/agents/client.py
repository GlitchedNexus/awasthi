"""Talk to the MCP endpoint in tests, over HTTP, as a real client would.

Each call builds a fresh app (``agents.server.create_app``), runs its lifespan,
and sends requests through ``httpx2.ASGITransport``; tools run in the test's
thread (``sync_to_async``), so they see the test's database transaction.
"""

from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager
from typing import Any

import httpx2
from asgiref.sync import async_to_sync
from mcp.client import Client
from mcp.client.streamable_http import streamable_http_client
from mcp_types import CallToolResult, Tool

from agents.server import create_app
from tests.users.factories import OAuthClientFactory, issue_token
from users.models import User

ORIGIN = "http://testserver"
MCP_URL = f"{ORIGIN}/mcp"

# What any MCP client sends with a JSON-RPC POST.
JSON_RPC_HEADERS = {
    "Accept": "application/json, text/event-stream",
    "Content-Type": "application/json",
}


def agent_token(
    user: User, scope: str, *, name: str = "Claude", resource: str | None = MCP_URL, **kwargs: Any
) -> str:
    """A token an agent called ``name`` got for ``user``, for the MCP endpoint by default."""
    return issue_token(
        user=user,
        scope=scope,
        application=OAuthClientFactory.create(name=name),
        resource=[resource] if resource else None,
        **kwargs,
    )


@asynccontextmanager
async def _http(
    token: str | None, base_url: str, headers: dict[str, str]
) -> AsyncIterator[httpx2.AsyncClient]:
    gate = create_app()
    sdk_app: Any = gate.app  # the SDK's Starlette app: runs its session manager
    if token:
        headers = {"Authorization": f"Bearer {token}", **headers}
    async with (
        sdk_app.router.lifespan_context(sdk_app),
        httpx2.AsyncClient(
            transport=httpx2.ASGITransport(app=gate), base_url=base_url, headers=headers
        ) as http,
    ):
        yield http


def _with_client[T](token: str, use: Callable[[Client], Awaitable[T]]) -> T:
    async def run() -> T:
        async with (
            _http(token, ORIGIN, {}) as http,
            Client(streamable_http_client(MCP_URL, http_client=http)) as client,
        ):
            return await use(client)

    return async_to_sync(run)()


def call_tool(token: str, name: str, arguments: dict[str, Any] | None = None) -> CallToolResult:
    """Call a tool as an MCP client holding ``token``."""
    return _with_client(token, lambda client: client.call_tool(name, arguments or {}))


def list_tools(token: str) -> list[Tool]:
    async def use(client: Client) -> list[Tool]:
        return (await client.list_tools()).tools

    return _with_client(token, use)


def post(
    token: str | None,
    body: object,
    *,
    base_url: str = ORIGIN,
    headers: dict[str, str] | None = None,
) -> httpx2.Response:
    """POST one raw JSON-RPC body to /mcp: to see the HTTP answer itself."""

    async def run() -> httpx2.Response:
        async with _http(token, base_url, {**JSON_RPC_HEADERS, **(headers or {})}) as http:
            return await http.post("/mcp", json=body)

    return async_to_sync(run)()


def tool_call(name: str, arguments: dict[str, Any] | None = None) -> dict[str, Any]:
    """A JSON-RPC ``tools/call`` request."""
    return {
        "jsonrpc": "2.0",
        "id": 1,
        "method": "tools/call",
        "params": {"name": name, "arguments": arguments or {}},
    }


def error_text(result: CallToolResult) -> str:
    """The message of a tool's error result (what the agent reads)."""
    texts = [getattr(content, "text", "") for content in result.content]
    return " ".join(texts) if result.is_error else f"not an error: {result.structured_content}"
