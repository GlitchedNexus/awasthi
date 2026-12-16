"""MCP tools, one module per resource (like serializers and views); each lists its ``TOOLS``."""

from agents.tools import application, approval_decision, team
from agents.tools.base import Caller, Tool, current_caller

# Every tool the MCP server offers, in the order clients list them.
TOOLS: list[Tool] = [*application.TOOLS, *approval_decision.TOOLS, *team.TOOLS]

__all__ = ["TOOLS", "Caller", "Tool", "current_caller"]
