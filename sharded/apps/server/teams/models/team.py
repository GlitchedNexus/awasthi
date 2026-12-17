from typing import ClassVar

from django.db import models
from django.db.models import Exists, OuterRef, Q

from core.history import track_history
from core.models import TimeStampedModel
from core.validators import DNS_LABEL_MAX_LENGTH, DNS_LABEL_PATTERN, validate_dns_label
from users.models import User


class TeamQuerySet(models.QuerySet["Team"]):
    def without_active_maintainer(self) -> TeamQuerySet:
        """Teams no active user can manage, e.g. after their maintainers left.

        Someone with ``teams.manage_any_team`` should appoint a new maintainer.
        """
        # Imported here: team_membership imports this module.
        from teams.models.team_membership import TeamMembership

        return self.exclude(
            Exists(TeamMembership.objects.active_maintainers().filter(team=OuterRef("pk")))
        )

    def managed_by(self, user: User) -> TeamQuerySet:
        """The teams ``user`` may manage: ``Team.can_be_managed_by(user)`` as a queryset."""
        # Imported here: team_membership imports this module.
        from teams.models.team_membership import TeamMembership

        if user.has_perm("teams.manage_any_team"):
            return self.all()
        return self.filter(
            Exists(
                TeamMembership.objects.active_maintainers().filter(team=OuterRef("pk"), user=user)
            )
        )

    def with_can_manage(self, user: User) -> TeamQuerySet:
        """Annotate ``can_manage``: ``Team.can_be_managed_by(user)`` for every team, in one query."""
        return self.annotate(
            can_manage=Exists(Team.objects.managed_by(user).filter(pk=OuterRef("pk")))
        )


TeamManager = models.Manager.from_queryset(TeamQuerySet)


@track_history()
class Team(TimeStampedModel):
    """A group of people that owns applications.

    Normally managed by its maintainers. Users with the ``manage_any_team``
    permission (org admins) can manage any team, so a team whose maintainers
    have all been deactivated can be given a new one.
    """

    slug = models.CharField(
        # A Kubernetes name, so it works as a label value (team=platform-team)
        # or, if ever needed, as part of a namespace or RBAC object name.
        max_length=DNS_LABEL_MAX_LENGTH,
        validators=[validate_dns_label],
        help_text="Short identifier, e.g. platform-team.",
    )
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)

    objects: ClassVar[TeamManager[Team]] = TeamManager()

    class Meta:
        ordering = ["slug"]
        permissions = [("manage_any_team", "Can manage the members of any team")]
        constraints = [
            models.UniqueConstraint(
                fields=["slug"],
                name="teams_team_slug_unique",
                violation_error_message="A team with this slug already exists.",
            ),
            models.CheckConstraint(
                condition=Q(slug__regex=DNS_LABEL_PATTERN), name="teams_team_slug_format"
            ),
            models.CheckConstraint(condition=~Q(name=""), name="teams_team_name_not_empty"),
        ]

    def __str__(self) -> str:
        return self.slug

    def can_be_managed_by(self, user: User) -> bool:
        """Whether ``user`` may manage this team's members.

        True for the team's active maintainers and for anyone with the
        ``teams.manage_any_team`` permission (org admins; superusers always),
        so a team whose maintainers were all deactivated can still be fixed.
        ``has_perm()`` is False for inactive users. The one rule behind
        ``teams.services`` and, later, the API's permission classes.
        """
        # Imported here: team_membership imports this module.
        from teams.models.team_membership import TeamMembership

        if user.has_perm("teams.manage_any_team"):
            return True
        return TeamMembership.objects.active_maintainers().filter(team=self, user=user).exists()
