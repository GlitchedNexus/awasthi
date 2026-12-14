"""Managing who belongs to a team.

Who may manage a team is decided by ``Team.can_be_managed_by()``: its active
maintainers, and org admins (``teams.manage_any_team``).

Every change locks the team's row first, so two concurrent requests can't both
remove "one of two" maintainers and leave the team with none.
"""

from django.core.exceptions import PermissionDenied
from django.db import transaction

from core.exceptions import ConflictError
from teams.models import Team, TeamMembership, TeamRole
from users.models import User

MAINTAINER = TeamRole.MAINTAINER


def add_member(*, team: Team, user: User, role: TeamRole, actor: User) -> TeamMembership:
    """Add ``user`` to ``team``. Only those who can manage the team may do this."""
    with transaction.atomic():
        _lock(team)
        _require_manager(team=team, actor=actor)
        if TeamMembership.objects.filter(team=team, user=user).exists():
            raise ConflictError("This user is already a member of the team.", field="user")
        return TeamMembership.objects.create(team=team, user=user, role=role)


def change_member_role(
    *, membership: TeamMembership, role: TeamRole, actor: User
) -> TeamMembership:
    """Change a member's role. Only those who can manage the team may do this."""
    with transaction.atomic():
        _lock(membership.team)
        membership.refresh_from_db()
        _require_manager(team=membership.team, actor=actor)
        if role != MAINTAINER:
            _keep_a_maintainer(membership)
        membership.role = role
        membership.save()
        return membership


def remove_member(*, membership: TeamMembership, actor: User) -> None:
    """Remove a member. Those who can manage the team may remove anyone; members may leave."""
    with transaction.atomic():
        _lock(membership.team)
        membership.refresh_from_db()
        if actor.pk != membership.user_id:
            _require_manager(team=membership.team, actor=actor)
        _keep_a_maintainer(membership)
        membership.delete()


def _lock(team: Team) -> None:
    # A lock can't be observed from a single-threaded test.
    Team.objects.select_for_update().filter(pk=team.pk).first()  # pragma: no mutate  # see above


def _require_manager(*, team: Team, actor: User) -> None:
    if not team.can_be_managed_by(actor):
        raise PermissionDenied("Only the team's maintainers can manage its members.")


def _keep_a_maintainer(membership: TeamMembership) -> None:
    """Refuse to take away the team's last active maintainer."""
    if membership.role != MAINTAINER:
        return
    others = (
        TeamMembership.objects.active_maintainers()
        .filter(team_id=membership.team_id)
        .exclude(pk=membership.pk)
    )
    if not others.exists():
        raise ConflictError("A team must keep at least one active maintainer.")
