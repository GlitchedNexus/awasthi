from django.conf import settings
from django.core.exceptions import PermissionDenied
from django.db import transaction

from approvals.models import ApprovalDecision, Outcome
from approvals.models.approval_decision import APPROVING, OUTCOME_FROM, OUTCOME_TO
from core.exceptions import ConflictError, ServiceError
from registry.models import Application
from registry.services import change_status
from teams.models import TeamMembership
from users.models import User


def decide(
    *, application: Application, outcome: Outcome, decided_by: User, comment: str = ""
) -> ApprovalDecision:
    """Record a reviewer's decision and move the application to its new status.

    Refuses (in this order) reviewers without ``approvals.decide``, reviewers
    in the owning team (unless ``APPROVALS_ALLOW_SELF_REVIEW``), a missing
    comment where one is required, an application in the wrong status, and
    approving or reinstating without an active technical contact. Either both
    the decision and the status change are saved, or neither.
    """
    outcome = Outcome(outcome)  # forms pass the plain value
    comment = comment.strip()
    if not decided_by.has_perm("approvals.decide"):
        raise PermissionDenied("Only reviewers can decide on applications.")
    with transaction.atomic():
        application = Application.objects.select_for_update().get(pk=application.pk)
        if not settings.APPROVALS_ALLOW_SELF_REVIEW and _in_owner_team(application, decided_by):
            raise PermissionDenied("You can't review applications of a team you belong to.")
        if outcome not in APPROVING and not comment:
            raise ServiceError("Explain this decision in a comment.", field="comment")
        expected = OUTCOME_FROM[outcome]
        if application.status != expected:
            raise ConflictError(
                f"{outcome.label} applies to {expected.label.lower()} applications; "
                f"this one is {application.get_status_display().lower()}."
            )
        if outcome in APPROVING and _needs_contact(application):
            raise ConflictError(
                "The application needs an active technical contact from its team first."
            )
        change_status(application=application, status=OUTCOME_TO[outcome])
        return ApprovalDecision.objects.create(
            application=application, outcome=outcome, comment=comment, decided_by=decided_by
        )


def _in_owner_team(application: Application, user: User) -> bool:
    # Any membership counts, whatever the role.
    return TeamMembership.objects.filter(team_id=application.owner_team_id, user=user).exists()


def _needs_contact(application: Application) -> bool:
    return Application.objects.needing_contact().filter(pk=application.pk).exists()
