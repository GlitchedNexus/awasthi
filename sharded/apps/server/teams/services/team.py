from django.core.exceptions import PermissionDenied
from django.db import transaction

from core.exceptions import ConflictError
from teams.models import Team, TeamMembership, TeamRole
from users.models import User


def create_team(*, slug: str, name: str, description: str = "", created_by: User) -> Team:
    """Create a team with its creator as its first maintainer."""
    with transaction.atomic():
        if Team.objects.filter(slug=slug).exists():
            raise ConflictError("A team with this slug already exists.", field="slug")
        team = Team.objects.create(slug=slug, name=name, description=description)
        TeamMembership.objects.create(team=team, user=created_by, role=TeamRole.MAINTAINER)
    return team


def update_team(
    *, team: Team, actor: User, name: str | None = None, description: str | None = None
) -> Team:
    """Change a team's name or description. ``None`` leaves a field as it is.

    The slug never changes here: it may already be a label value elsewhere.
    Only those who can manage the team (``Team.can_be_managed_by()``) may do this.
    """
    if not team.can_be_managed_by(actor):
        raise PermissionDenied("Only the team's maintainers can change it.")
    if name is not None:
        team.name = name
    if description is not None:
        team.description = description
    team.save()
    return team
