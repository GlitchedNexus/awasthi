from typing import ClassVar

from django.conf import settings
from django.db import models
from django.db.models import Q

from core.history import track_history
from core.models import TimeStampedModel
from teams.models.team import Team


class TeamRole(models.TextChoices):
    MAINTAINER = "maintainer", "Maintainer"
    MEMBER = "member", "Member"


class TeamMembershipQuerySet(models.QuerySet["TeamMembership"]):
    def active_maintainers(self) -> TeamMembershipQuerySet:
        """Maintainers who can still log in: the ones who can manage the team."""
        return self.filter(role=TeamRole.MAINTAINER, user__is_active=True)


TeamMembershipManager = models.Manager.from_queryset(TeamMembershipQuerySet)


@track_history()
class TeamMembership(TimeStampedModel):
    """A user's place in a team.

    Maintainers manage the team, its members and (later) its applications;
    members can only view. Maintainers can't step down or leave if that would
    leave the team without an *active* maintainer (``teams.services``).
    Deactivating a user is never refused, though: a team it strands shows up in
    ``Team.objects.without_active_maintainer()`` for an org admin to fix.
    """

    team = models.ForeignKey(Team, on_delete=models.CASCADE, related_name="memberships")
    # PROTECT: deleting a user must not silently remove a team's last maintainer.
    # Deactivate users instead (is_active=False).
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="team_memberships"
    )
    role = models.CharField(max_length=20, choices=TeamRole.choices, default=TeamRole.MEMBER)

    objects: ClassVar[TeamMembershipManager[TeamMembership]] = TeamMembershipManager()

    class Meta:
        ordering = ["team__slug", "user__username"]
        constraints = [
            models.UniqueConstraint(
                fields=["team", "user"],
                name="teams_teammembership_unique_user",
                violation_error_message="This user is already a member of the team.",
            ),
            models.CheckConstraint(
                condition=Q(role__in=TeamRole.values), name="teams_teammembership_role_valid"
            ),
        ]

    def __str__(self) -> str:
        return f"{self.user} in {self.team} ({self.role})"
