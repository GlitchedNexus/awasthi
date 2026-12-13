"""Tests for approvals/models/approval_decision.py."""

import pytest
from django.db import IntegrityError
from django.db.models import ProtectedError

from approvals.models import ApprovalDecision, Outcome
from tests.approvals.factories import ApprovalDecisionFactory
from tests.registry.factories import ApplicationFactory
from tests.users.factories import UserFactory

pytestmark = pytest.mark.django_db


def test_str_names_outcome_application_and_reviewer() -> None:
    decision = ApprovalDecisionFactory.build(
        outcome=Outcome.REQUEST_CHANGES,
        application=ApplicationFactory.build(code="billing"),
        decided_by=UserFactory.build(username="rev"),
    )

    assert str(decision) == "Request changes billing by rev"


def test_decisions_are_listed_oldest_first() -> None:
    first = ApprovalDecisionFactory.create()
    second = ApprovalDecisionFactory.create(application=first.application)

    assert list(ApprovalDecision.objects.all()) == [first, second]


def test_database_rejects_unknown_outcome() -> None:
    with pytest.raises(IntegrityError, match="approvals_approvaldecision_outcome_valid"):
        ApprovalDecisionFactory.create(outcome="veto", comment="No.")


@pytest.mark.parametrize(
    "outcome", [Outcome.REJECT, Outcome.REQUEST_CHANGES, Outcome.SUSPEND, Outcome.REOPEN]
)
def test_database_requires_a_comment(outcome: Outcome) -> None:
    with pytest.raises(IntegrityError, match="approvals_approvaldecision_comment_required"):
        ApprovalDecisionFactory.create(outcome=outcome, comment="")


@pytest.mark.parametrize("outcome", [Outcome.APPROVE, Outcome.REINSTATE])
def test_approving_needs_no_comment(outcome: Outcome) -> None:
    assert ApprovalDecisionFactory.create(outcome=outcome, comment="").comment == ""


def test_database_refuses_to_change_a_decision() -> None:
    decision = ApprovalDecisionFactory.create()
    decision.comment = "Second thoughts."

    with pytest.raises(IntegrityError, match="approvals_approvaldecision_no_update"):
        decision.save()


def test_database_refuses_to_delete_a_decision() -> None:
    decision = ApprovalDecisionFactory.create()

    with pytest.raises(IntegrityError, match="approvals_approvaldecision_no_delete"):
        ApprovalDecision.objects.filter(pk=decision.pk).delete()


def test_reviewed_application_cannot_be_deleted() -> None:
    decision = ApprovalDecisionFactory.create()

    with pytest.raises(ProtectedError, match="ApprovalDecision.application"):
        decision.application.delete()


def test_reviewer_with_decisions_cannot_be_deleted() -> None:
    decision = ApprovalDecisionFactory.create()

    with pytest.raises(ProtectedError, match="ApprovalDecision.decided_by"):
        decision.decided_by.delete()
