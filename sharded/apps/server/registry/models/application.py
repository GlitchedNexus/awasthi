from typing import ClassVar

import pgtrigger
from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Exists, OuterRef, Q

from core.history import track_history
from core.models import TimeStampedModel
from core.validators import DNS_LABEL_PATTERN, validate_dns_label
from teams.models import Team, TeamMembership
from users.models import User

# The code becomes the application's Kubernetes namespace. 50 rather than 63
# leaves room for a "-<environment>" suffix later.
CODE_MAX_LENGTH = 50
# Namespaces Kubernetes itself uses (default, kube-system, kube-public, ...).
RESERVED_CODE = "default"
RESERVED_CODE_PREFIX = "kube-"


def validate_code_not_reserved(value: str) -> None:
    if value == RESERVED_CODE or value.startswith(RESERVED_CODE_PREFIX):
        raise ValidationError("This code is reserved by Kubernetes.", code="reserved_code")


class ApplicationStatus(models.TextChoices):
    DRAFT = "draft", "Draft"
    SUBMITTED = "submitted", "Submitted"
    CHANGES_REQUESTED = "changes_requested", "Changes requested"
    APPROVED = "approved", "Approved"
    REJECTED = "rejected", "Rejected"
    SUSPENDED = "suspended", "Suspended"
    DECOMMISSIONED = "decommissioned", "Decommissioned"


class Criticality(models.TextChoices):
    LOW = "low", "Low"
    MEDIUM = "medium", "Medium"
    HIGH = "high", "High"


_S = ApplicationStatus

# Every status change an application can go through. Who may make which change
# is up to the services: team managers submit, withdraw and decommission;
# approvals (later) approve, reject, request changes, suspend, reinstate and
# reopen. Reopening (rejected -> draft) is a reviewer's decision: it lets the
# team fix and resubmit under the same code instead of registering a new one.
TRANSITIONS: dict[str, frozenset[str]] = {
    _S.DRAFT: frozenset({_S.SUBMITTED}),
    _S.SUBMITTED: frozenset({_S.DRAFT, _S.APPROVED, _S.REJECTED, _S.CHANGES_REQUESTED}),
    _S.CHANGES_REQUESTED: frozenset({_S.SUBMITTED}),
    _S.APPROVED: frozenset({_S.SUSPENDED, _S.DECOMMISSIONED}),
    _S.SUSPENDED: frozenset({_S.APPROVED, _S.DECOMMISSIONED}),
    _S.REJECTED: frozenset({_S.DRAFT}),
    _S.DECOMMISSIONED: frozenset(),
}

_DETAILS = frozenset({"name", "description", "repository_url", "technical_contact"})

# Fields a team can change in each status. The code is fixed once submitted (a
# trigger enforces that too); criticality after approval and the owning team
# need a review, so they wait for approvals.
EDITABLE_FIELDS: dict[str, frozenset[str]] = {
    _S.DRAFT: _DETAILS | {"code", "criticality"},
    _S.SUBMITTED: frozenset(),
    _S.CHANGES_REQUESTED: _DETAILS | {"criticality"},
    _S.APPROVED: _DETAILS,
    _S.SUSPENDED: _DETAILS,
    _S.REJECTED: frozenset(),
    _S.DECOMMISSIONED: frozenset(),
}

# Applications that are over: they need no contact.
CLOSED_STATUSES = frozenset({_S.REJECTED, _S.DECOMMISSIONED})

# Applications that were approved at some point: the catalog everyone may see.
# The rest (drafts, reviews in progress, rejections) only the owning team,
# reviewers and org admins see (``ApplicationQuerySet.visible_to``).
CATALOG_STATUSES = frozenset({_S.APPROVED, _S.SUSPENDED, _S.DECOMMISSIONED})

# What the owning team's managers can do to an application (registry.services);
# Application.team_actions() says which of them its status allows.
TEAM_ACTIONS = ("edit", "submit", "withdraw", "decommission", "delete")


class ApplicationQuerySet(models.QuerySet["Application"]):
    def needing_contact(self) -> ApplicationQuerySet:
        """Open applications whose technical contact is inactive or has left the team.

        Deactivating users and removing team members is never blocked; the
        team's managers assign a new contact instead.
        """
        contact_is_active_member = TeamMembership.objects.filter(
            team=OuterRef("owner_team"), user=OuterRef("technical_contact"), user__is_active=True
        )
        return self.exclude(status__in=CLOSED_STATUSES).exclude(Exists(contact_is_active_member))

    def visible_to(self, user: User) -> ApplicationQuerySet:
        """The applications ``user`` may see.

        Everyone sees the catalog (``CATALOG_STATUSES``); the owning team's
        members, reviewers and org admins also see the rest.
        """
        if user.is_reviewer or user.is_org_admin:
            return self.all()
        in_owner_team = TeamMembership.objects.filter(team=OuterRef("owner_team"), user=user)
        return self.filter(Q(status__in=CATALOG_STATUSES) | Q(Exists(in_owner_team)))

    def matching(
        self,
        *,
        status: str | None = None,
        owner_team: str | None = None,
        criticality: str | None = None,
        needs_contact: bool,
    ) -> ApplicationQuerySet:
        """Filter by the list filters clients use (``ApplicationFilterSerializer``)."""
        applications = self
        if status:
            applications = applications.filter(status=status)
        if owner_team:
            applications = applications.filter(owner_team__slug=owner_team)
        if criticality:
            applications = applications.filter(criticality=criticality)
        if needs_contact:
            applications = applications.needing_contact()
        return applications

    def with_can_manage(self, user: User) -> ApplicationQuerySet:
        """Annotate ``can_manage``: whether ``user`` manages the owning team, in one query."""
        return self.annotate(
            can_manage=Exists(Team.objects.managed_by(user).filter(pk=OuterRef("owner_team")))
        )


ApplicationManager = models.Manager.from_queryset(ApplicationQuerySet)


@track_history()
class Application(TimeStampedModel):
    """A registered application, owned by a team.

    ``code`` is its permanent identifier and future Kubernetes namespace: unique
    forever (deleting a draft is the only way to free one), and fixed once the
    application has left ``draft``. Only drafts can be deleted. Both rules are
    database triggers (``Meta.triggers``), so they hold outside the services too.
    """

    code = models.CharField(
        max_length=CODE_MAX_LENGTH,
        validators=[validate_dns_label, validate_code_not_reserved],
        help_text="Permanent identifier and future namespace, e.g. billing-api.",
    )
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    owner_team = models.ForeignKey(Team, on_delete=models.PROTECT, related_name="applications")
    technical_contact = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="contact_for"
    )
    repository_url = models.URLField(blank=True)
    criticality = models.CharField(max_length=20, choices=Criticality.choices)
    status = models.CharField(
        max_length=20, choices=ApplicationStatus.choices, default=ApplicationStatus.DRAFT
    )

    objects: ClassVar[ApplicationManager[Application]] = ApplicationManager()

    class Meta:
        ordering = ["code"]
        constraints = [
            models.UniqueConstraint(
                fields=["code"],
                name="registry_application_code_unique",
                violation_error_message="An application with this code already exists.",
            ),
            models.CheckConstraint(
                condition=Q(code__regex=DNS_LABEL_PATTERN),
                name="registry_application_code_format",
            ),
            models.CheckConstraint(
                condition=~Q(code=RESERVED_CODE) & ~Q(code__startswith=RESERVED_CODE_PREFIX),
                name="registry_application_code_not_reserved",
            ),
            models.CheckConstraint(
                condition=~Q(name=""), name="registry_application_name_not_empty"
            ),
            models.CheckConstraint(
                condition=Q(criticality__in=Criticality.values),
                name="registry_application_criticality_valid",
            ),
            models.CheckConstraint(
                condition=Q(status__in=ApplicationStatus.values),
                name="registry_application_status_valid",
            ),
        ]
        # Rules a CHECK constraint can't express, because they compare the row
        # before and after. They raise check_violation, so Django reports them as
        # IntegrityError like the constraints above, named in the message.
        triggers = [
            pgtrigger.Trigger(
                name="registry_application_code_immutable",
                when=pgtrigger.Before,
                operation=pgtrigger.Update,
                condition=pgtrigger.Q(old__code__df=pgtrigger.F("new__code"))
                & ~pgtrigger.Q(old__status=ApplicationStatus.DRAFT.value),
                func="""
                    RAISE EXCEPTION 'registry_application_code_immutable: the code of a submitted application cannot change'
                        USING ERRCODE = 'check_violation';
                """,
            ),
            pgtrigger.Trigger(
                name="registry_application_delete_not_draft",
                when=pgtrigger.Before,
                operation=pgtrigger.Delete,
                condition=~pgtrigger.Q(old__status=ApplicationStatus.DRAFT.value),
                func="""
                    RAISE EXCEPTION 'registry_application_delete_not_draft: only draft applications can be deleted'
                        USING ERRCODE = 'check_violation';
                """,
            ),
        ]

    def __str__(self) -> str:
        return self.code

    def can_move_to(self, status: ApplicationStatus) -> bool:
        return status in TRANSITIONS[self.status]

    def editable_fields(self) -> frozenset[str]:
        return EDITABLE_FIELDS[self.status]

    def team_actions(self) -> frozenset[str]:
        """What the owning team's managers may do to it now (``registry.services``).

        Some of ``TEAM_ACTIONS``. Reviewers' outcomes aren't here: they belong
        to the approvals app.
        """
        possible = {
            "edit": bool(self.editable_fields()),
            "submit": self.can_move_to(ApplicationStatus.SUBMITTED),
            "withdraw": self.status == ApplicationStatus.SUBMITTED,
            "decommission": self.can_move_to(ApplicationStatus.DECOMMISSIONED),
            "delete": self.status == ApplicationStatus.DRAFT,
        }
        return frozenset(action for action, allowed in possible.items() if allowed)
