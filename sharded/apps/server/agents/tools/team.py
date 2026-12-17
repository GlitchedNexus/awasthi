"""Tools for teams and their members (the REST API's /teams/)."""

from typing import Annotated

from django.db.models import Q
from mcp.server.mcpserver.exceptions import ToolError
from pydantic import Field

from agents.tools.base import Tool, ToolResult, caller, page_of, serializer_context, valid
from core.permissions import READ_SCOPE, WRITE_SCOPE
from teams.models import Team, TeamMembership, TeamRole
from teams.serializers import (
    TeamMembershipCreateSerializer,
    TeamMembershipSerializer,
    TeamMembershipUpdateSerializer,
    TeamSerializer,
)

TeamSlug = Annotated[str, Field(description="The team's slug, e.g. payments.")]
Role = Annotated[str, Field(description=f"One of: {', '.join(TeamRole.values)}.")]

# Parameter defaults are marked "pragma: no mutate": the SDK reads them from the
# signature (for the input schema) and always passes every argument, so a
# changed default in mutmut's copy of a function is never used.


def _team(slug: str) -> Team:
    try:
        return Team.objects.with_can_manage(caller().user).get(slug=slug)
    except Team.DoesNotExist as error:
        raise ToolError(f"No team {slug!r}.") from error


def _membership(team: Team, username: str) -> TeamMembership:
    try:
        return TeamMembership.objects.get(team=team, user__username=username)
    except TeamMembership.DoesNotExist as error:
        raise ToolError(f"{username!r} isn't in {team.slug!r}.") from error


def list_teams(
    search: Annotated[
        str, Field(description="Part of a team's slug or name.")
    ] = "",  # pragma: no mutate  # default
    page: int = 1,  # pragma: no mutate  # default
) -> ToolResult:
    """List teams, 50 a page. Each says whether the user can manage it (can.manage)."""
    teams = Team.objects.with_can_manage(caller().user)
    if search:
        teams = teams.filter(Q(slug__icontains=search) | Q(name__icontains=search))
    return page_of(teams.order_by("slug"), page, TeamSerializer)


def get_team(team: TeamSlug) -> ToolResult:
    """Show a team and its members, with their roles."""
    found = _team(team)
    members = TeamMembership.objects.filter(team=found).select_related("user").order_by("pk")
    # No context: the team is annotated with whether the user can manage it.
    return {
        **TeamSerializer(found).data,
        "members": TeamMembershipSerializer(members, many=True).data,
    }


def add_team_member(team: TeamSlug, username: str, role: Role = TeamRole.MEMBER) -> ToolResult:
    """Add an active user to a team. Only the team's maintainers (and org admins) may."""
    context = {**serializer_context(), "team": _team(team)}
    serializer = TeamMembershipCreateSerializer(
        data={"user": username, "role": role}, context=context
    )
    valid(serializer)
    serializer.save()
    return serializer.data


def change_member_role(team: TeamSlug, username: str, role: Role) -> ToolResult:
    """Make a member a maintainer, or a maintainer a member.

    A team always keeps an active maintainer.
    """
    membership = _membership(_team(team), username)
    serializer = TeamMembershipUpdateSerializer(
        membership, data={"role": role}, context=serializer_context()
    )
    valid(serializer)
    serializer.save()
    return serializer.data


TOOLS = [
    Tool(list_teams, READ_SCOPE, "List teams", read_only=True),
    Tool(get_team, READ_SCOPE, "Show a team", read_only=True),
    Tool(add_team_member, WRITE_SCOPE, "Add a team member"),
    Tool(change_member_role, WRITE_SCOPE, "Change a member's role", idempotent=True),
]
