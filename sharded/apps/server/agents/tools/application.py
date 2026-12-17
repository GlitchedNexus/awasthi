"""Tools for applications and their lifecycle (the REST API's /registry/applications/).

Deleting and decommissioning aren't tools: they can't be undone, so a person
does them in the web app.
"""

from typing import Annotated, Any

from django.db.models import Q
from mcp.server.mcpserver.exceptions import ToolError
from pydantic import Field

from agents.tools.base import Tool, ToolResult, caller, page_of, serializer_context, valid
from approvals.models import ApprovalDecision
from approvals.serializers import ApprovalDecisionSerializer
from core.permissions import READ_SCOPE, WRITE_SCOPE
from registry.models import Application, ApplicationStatus, Criticality
from registry.serializers import (
    ApplicationCreateSerializer,
    ApplicationFilterSerializer,
    ApplicationSerializer,
    ApplicationUpdateSerializer,
)
from registry.services import submit_application as submit
from registry.services import withdraw_application as withdraw

Code = Annotated[str, Field(description="The application's code, e.g. billing-api.")]
CriticalityName = Annotated[str, Field(description=f"One of: {', '.join(Criticality.values)}.")]
Username = Annotated[str, Field(description="Username of an active member of the owning team.")]

# Parameter defaults are marked "pragma: no mutate": the SDK reads them from the
# signature (for the input schema) and always passes every argument, so a
# changed default in mutmut's copy of a function is never used.


def _visible() -> Any:
    user = caller().user
    return (
        Application.objects.visible_to(user)
        .with_can_manage(user)
        .select_related("owner_team", "technical_contact")
    )


def _application(code: str) -> Application:
    try:
        found: Application = _visible().get(code=code)
    except Application.DoesNotExist as error:
        # The same for a hidden application: nothing says it exists.
        raise ToolError(f"No application {code!r}.") from error
    return found


def _shown(application: Application) -> ToolResult:
    return dict(ApplicationSerializer(application, context=serializer_context()).data)


def list_applications(
    status: Annotated[
        str, Field(description=f"Only this status: {', '.join(ApplicationStatus.values)}.")
    ] = "",  # pragma: no mutate  # default
    owner_team: Annotated[
        str, Field(description="Only this team's (its slug).")
    ] = "",  # pragma: no mutate  # default
    criticality: Annotated[
        str, Field(description="Only this criticality.")
    ] = "",  # pragma: no mutate  # default
    needs_contact: Annotated[
        bool, Field(description="Only open ones whose technical contact must be replaced.")
    ] = False,  # pragma: no mutate  # default
    search: Annotated[
        str, Field(description="Part of a code or name.")
    ] = "",  # pragma: no mutate  # default
    page: int = 1,  # pragma: no mutate  # default
) -> ToolResult:
    """List the applications the user can see, 50 a page.

    Everyone sees approved, suspended and decommissioned ones; the owning team,
    reviewers and org admins also see the rest. Each says what the user may do
    with it (can) and which fields they may change (editable_fields).
    """
    given = {"status": status, "owner_team": owner_team, "criticality": criticality}
    filters = valid(
        ApplicationFilterSerializer(
            data={name: value for name, value in given.items() if value}
            | {"needs_contact": needs_contact}
        )
    )
    applications = _visible().matching(**filters)
    if search:
        applications = applications.filter(Q(code__icontains=search) | Q(name__icontains=search))
    return page_of(applications.order_by("code"), page, ApplicationSerializer)


def get_application(code: Code) -> ToolResult:
    """Show an application, and its review decisions if the user may see them."""
    application = _application(code)
    decisions = (
        ApprovalDecision.objects.visible_to(caller().user)
        .filter(application=application)
        .select_related("application", "decided_by")
    )
    return _shown(application) | {
        "decisions": ApprovalDecisionSerializer(decisions, many=True).data
    }


def register_application(
    code: Annotated[str, Field(description="Unique; lowercase letters, digits and hyphens.")],
    name: str,
    owner_team: Annotated[str, Field(description="Slug of a team the user manages.")],
    technical_contact: Username,
    criticality: CriticalityName,
    description: str = "",  # pragma: no mutate  # default
    repository_url: str = "",  # pragma: no mutate  # default
) -> ToolResult:
    """Register a draft application for a team the user manages."""
    serializer = ApplicationCreateSerializer(
        data={
            "code": code,
            "name": name,
            "owner_team": owner_team,
            "technical_contact": technical_contact,
            "criticality": criticality,
            "description": description,
            "repository_url": repository_url,
        },
        context=serializer_context(),
    )
    valid(serializer)
    return _shown(serializer.save())


def update_application(
    code: Code,
    new_code: Annotated[str | None, Field(description="Drafts only.")] = None,
    name: str | None = None,
    description: str | None = None,
    repository_url: str | None = None,
    technical_contact: Username | None = None,
    criticality: CriticalityName | None = None,
) -> ToolResult:
    """Change some of an application's details; leave the rest out.

    Which fields may change depends on its status: see its editable_fields.
    """
    changes = {
        "code": new_code,
        "name": name,
        "description": description,
        "repository_url": repository_url,
        "technical_contact": technical_contact,
        "criticality": criticality,
    }
    serializer = ApplicationUpdateSerializer(
        _application(code),
        data={field: value for field, value in changes.items() if value is not None},
        partial=True,
        context=serializer_context(),
    )
    valid(serializer)
    return _shown(serializer.save())


def submit_application(code: Code) -> ToolResult:
    """Send a draft (or one with changes requested) to the reviewers."""
    return _shown(submit(application=_application(code), actor=caller().user))


def withdraw_application(code: Code) -> ToolResult:
    """Take a submitted application back from review, to draft."""
    return _shown(withdraw(application=_application(code), actor=caller().user))


TOOLS = [
    Tool(list_applications, READ_SCOPE, "List applications", read_only=True),
    Tool(get_application, READ_SCOPE, "Show an application", read_only=True),
    Tool(register_application, WRITE_SCOPE, "Register an application"),
    Tool(update_application, WRITE_SCOPE, "Change an application", idempotent=True),
    Tool(submit_application, WRITE_SCOPE, "Send an application for review"),
    Tool(
        withdraw_application, WRITE_SCOPE, "Take an application back from review", idempotent=True
    ),
]
