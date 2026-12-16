from django.apps import AppConfig


class AgentsConfig(AppConfig):
    """The MCP server: users' agents work with the registry through tools (README "MCP")."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "agents"
