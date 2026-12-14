import pgtrigger
from django.conf import settings
from django.db import models
from django.db.models import Q

from registry.models import Application, ApplicationStatus


class Outcome(models.TextChoices):
    APPROVE = "approve", "Approve"
    REJECT = "reject", "Reject"
    REQUEST_CHANGES = "request_changes", "Request changes"
    SUSPEND = "suspend", "Suspend"
    REINSTATE = "reinstate", "Reinstate"
    REOPEN = "reopen", "Reopen"


_S = ApplicationStatus

# Each outcome applies to applications in one status and moves them to another.
OUTCOME_FROM: dict[str, ApplicationStatus] = {
    Outcome.APPROVE: _S.SUBMITTED,
    Outcome.REJECT: _S.SUBMITTED,
    Outcome.REQUEST_CHANGES: _S.SUBMITTED,
    Outcome.SUSPEND: _S.APPROVED,
    Outcome.REINSTATE: _S.SUSPENDED,
    Outcome.REOPEN: _S.REJECTED,
}
OUTCOME_TO: dict[str, ApplicationStatus] = {
    Outcome.APPROVE: _S.APPROVED,
    Outcome.REJECT: _S.REJECTED,
    Outcome.REQUEST_CHANGES: _S.CHANGES_REQUESTED,
    Outcome.SUSPEND: _S.SUSPENDED,
    Outcome.REINSTATE: _S.APPROVED,
    Outcome.REOPEN: _S.DRAFT,
}
# Outcomes that leave an application approved: they need no explanation, but
# do need an active technical contact.
APPROVING = frozenset({Outcome.APPROVE, Outcome.REINSTATE})


class ApprovalDecision(models.Model):
    """A reviewer's decision on an application, and the status change it made.

    Decisions are the application's review history: they can't be changed or
    deleted (database triggers), and an application with decisions can't be
    deleted either (PROTECT). Make them with ``approvals.services.decide()``.
    """

    application = models.ForeignKey(Application, on_delete=models.PROTECT, related_name="decisions")
    # PROTECT: reviewers are deactivated, never deleted, so decisions keep their author.
    decided_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="approval_decisions"
    )
    outcome = models.CharField(max_length=20, choices=Outcome.choices)
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at", "pk"]
        permissions = [("decide", "Can decide on applications")]
        constraints = [
            models.CheckConstraint(
                condition=Q(outcome__in=Outcome.values),
                name="approvals_approvaldecision_outcome_valid",
            ),
            models.CheckConstraint(
                condition=Q(outcome__in=APPROVING) | ~Q(comment=""),
                name="approvals_approvaldecision_comment_required",
            ),
        ]
        # The history only grows. Raise check_violation (IntegrityError), like
        # the constraints; pgtrigger.ignore() can lift them for a data repair.
        triggers = [
            pgtrigger.Trigger(
                name="approvals_approvaldecision_no_update",
                when=pgtrigger.Before,
                operation=pgtrigger.Update,
                func="""
                    RAISE EXCEPTION 'approvals_approvaldecision_no_update: decisions cannot be changed'
                        USING ERRCODE = 'check_violation';
                """,
            ),
            pgtrigger.Trigger(
                name="approvals_approvaldecision_no_delete",
                when=pgtrigger.Before,
                operation=pgtrigger.Delete,
                func="""
                    RAISE EXCEPTION 'approvals_approvaldecision_no_delete: decisions cannot be deleted'
                        USING ERRCODE = 'check_violation';
                """,
            ),
        ]

    def __str__(self) -> str:
        return f"{self.get_outcome_display()} {self.application} by {self.decided_by}"
