"""Tests for approvals/models/approval_decision.py."""

from collections.abc import Callable

import pytest
from django.contrib.auth.models import Group
from django.db import IntegrityError
from django.db.models import ProtectedError

from approvals.models import ApprovalDecision, Outcome
from approvals.models.approval_decision import outcomes_from
from registry.models import ApplicationStatus
from teams.models import TeamRole
from tests.approvals.factories import ApprovalDecisionFactory
from tests.registry.factories import ApplicationFactory
from tests.teams.factories import TeamMembershipFactory
from tests.users.factories import UserFactory
from users.models import User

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


# --- outcomes_from -----------------------------------------------------------------

S = ApplicationStatus
O = Outcome  # noqa: E741  # short alias for the parametrize table


@pytest.mark.parametrize(
    ("status", "outcomes"),
    [
        (S.DRAFT, []),
        (S.SUBMITTED, [O.APPROVE, O.REJECT, O.REQUEST_CHANGES]),
        (S.CHANGES_REQUESTED, []),
        (S.APPROVED, [O.SUSPEND]),
        (S.SUSPENDED, [O.REINSTATE]),
        (S.REJECTED, [O.REOPEN]),
        (S.DECOMMISSIONED, []),
    ],
)
def test_outcomes_from_each_status(status: ApplicationStatus, outcomes: list[Outcome]) -> None:
    assert outcomes_from(status) == outcomes


# --- ApprovalDecision.objects.visible_to() ------------------------------------------


def _member_of_owner_team(decision: ApprovalDecision) -> User:
    team = decision.application.owner_team
    return TeamMembershipFactory.create(team=team, role=TeamRole.MEMBER).user


def _maintainer_of_another_team(decision: ApprovalDecision) -> User:
    return TeamMembershipFactory.create(role=TeamRole.MAINTAINER).user


def _in_group(group: str) -> Callable[[ApprovalDecision], User]:
    def make(decision: ApprovalDecision) -> User:
        user = UserFactory.create()
        user.groups.add(Group.objects.get(name=group))
        return user

    return make


@pytest.mark.parametrize(
    ("viewer", "sees_it"),
    [
        (_member_of_owner_team, True),
        (_in_group("Reviewers"), True),
        (_in_group("Org admins"), True),
        (_maintainer_of_another_team, False),
    ],
)
def test_who_sees_a_decision_on_an_approved_application(
    viewer: Callable[[ApprovalDecision], User], sees_it: bool
) -> None:
    decision = ApprovalDecisionFactory.create()  # its application is approved: in the catalog
    user = viewer(decision)

    visible = ApprovalDecision.objects.visible_to(user).filter(pk=decision.pk).exists()

    assert visible is sees_it
