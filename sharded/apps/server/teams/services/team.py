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
