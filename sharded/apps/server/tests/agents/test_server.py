"""Tests for agents/server.py."""

from typing import Any

import pytest
from asgiref.sync import async_to_sync
from starlette.types import Receive, Scope, Send

from agents.server import with_mcp


def _recorder(name: str, seen: list[tuple[str, Scope, Receive, Send]]) -> Any:
    async def app(scope: Scope, receive: Receive, send: Send) -> None:
        seen.append((name, scope, receive, send))

    return app


@pytest.mark.parametrize(
    ("scope", "served_by"),
    [
        ({"type": "http", "path": "/mcp"}, "mcp"),
        ({"type": "lifespan"}, "mcp"),
        ({"type": "http", "path": "/api/v1/users/me/"}, "django"),
        ({"type": "http", "path": "/mcp/tools"}, "django"),
        ({"type": "websocket", "path": "/ws"}, "django"),
    ],
)
def test_mcp_gets_its_path_and_the_lifespan_django_the_rest(
    scope: dict[str, str], served_by: str
) -> None:
    seen: list[tuple[str, Scope, Receive, Send]] = []
    application = with_mcp(_recorder("django", seen), _recorder("mcp", seen))

    async def receive() -> Any:
        return None

    async def send(message: Any) -> None:
        pass

    async_to_sync(application)(scope, receive, send)

    # The request goes on unchanged
    assert seen == [(served_by, scope, receive, send)]
