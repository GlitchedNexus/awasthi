"""The MCP server: ``/mcp``, beside Django in the same ASGI application.

``create_app()`` builds the SDK's Streamable HTTP app, stateless and with JSON
responses (no sessions to keep, so any worker can answer), behind
``agents.gate``; ``with_mcp()`` routes ``/mcp`` (and the ASGI lifespan) to it
and everything else to Django.
"""

from mcp.server.mcpserver import MCPServer
from mcp.server.transport_security import TransportSecuritySettings
from starlette.types import ASGIApp, Receive, Scope, Send

from agents.gate import TokenGate
from agents.tools import TOOLS
from agents.tools.base import MCP_RESOURCE_PATH

MCP_PATH = f"/{MCP_RESOURCE_PATH}"

INSTRUCTIONS = """\
Sharded is a registry of a company's applications, the teams that own them,
and the reviews that approve them. You act for the signed-in user: you see and
may do only what they may.

Applications move draft -> submitted -> approved (or changes_requested or
rejected); approved ones can be suspended and decommissioned. Teams' managers
register, change and submit them; reviewers decide. Each application says what
the user may do with it now (can) and which fields they may change
(editable_fields): check those before trying a change.
"""


def build_server() -> MCPServer:
    """An MCP server offering every tool in ``agents.tools``."""
    server = MCPServer(name="sharded", title="Sharded", instructions=INSTRUCTIONS)
    for tool in TOOLS:
        server.add_tool(tool.handler(), title=tool.title, annotations=tool.annotations)
    return server


def create_app(server: MCPServer | None = None) -> TokenGate:
    """The ``/mcp`` ASGI app: the SDK's Streamable HTTP transport behind the gate."""
    app = (server or build_server()).streamable_http_app(
        # pragma below: also the SDK's default, so no change is visible.
        streamable_http_path=MCP_PATH,  # pragma: no mutate  # see above
        stateless_http=True,
        json_response=True,
        # The gate checks Host and Origin against Django's settings instead.
        transport_security=TransportSecuritySettings(enable_dns_rebinding_protection=False),
    )
    return TokenGate(app)


def with_mcp(django: ASGIApp, mcp: ASGIApp | None = None) -> ASGIApp:
    """Serve ``/mcp`` with ``mcp`` (``create_app()`` by default), and the rest with Django.

    The lifespan goes to the MCP app only: Django has none to run.
    """
    mcp_app = mcp or create_app()

    async def application(scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] == "lifespan" or scope.get("path") == MCP_PATH:
            await mcp_app(scope, receive, send)
        else:
            await django(scope, receive, send)

    return application
