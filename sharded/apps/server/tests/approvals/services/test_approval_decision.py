"""Tests for approvals/services/approval_decision.py."""

import pytest
from django.core.exceptions import PermissionDenied
from django.test import override_settings

from approvals.models import ApprovalDecision, Outcome
from approvals.services import decide
from core.exceptions import ConflictError, ServiceError
from registry.models import Application, ApplicationStatus
from tests.registry.factories import ApplicationFactory
from tests.teams.factories import TeamMembershipFactory
from tests.users.factories import UserFactory
from users.models import User

pytestmark = pytest.mark.django_db

S = ApplicationStatus
O = Outcome  # noqa: E741  # short alias for the parametrize tables


def _status(application: Application) -> str:
    application.refresh_from_db()
    return application.status


def _decisions(application: Application) -> list[tuple[str, int, str]]:
    return list(application.decisions.values_list("outcome", "decided_by", "comment"))


@pytest.mark.parametrize(
    ("start", "outcome", "end"),
    [
        (S.SUBMITTED, O.APPROVE, S.APPROVED),
        (S.SUBMITTED, O.REJECT, S.REJECTED),
        (S.SUBMITTED, O.REQUEST_CHANGES, S.CHANGES_REQUESTED),
        (S.APPROVED, O.SUSPEND, S.SUSPENDED),
        (S.SUSPENDED, O.REINSTATE, S.APPROVED),
        (S.REJECTED, O.REOPEN, S.DRAFT),
    ],
)
def test_decision_moves_the_application_and_is_recorded(
    reviewer: User, start: ApplicationStatus, outcome: Outcome, end: ApplicationStatus
) -> None:
    application = ApplicationFactory.create(status=start)

    decision = decide(
        application=application, outcome=outcome, comment="Because.", decided_by=reviewer
    )

    assert _status(application) == end
    assert _decisions(application) == [(outcome, reviewer.pk, "Because.")]
    assert decision == ApprovalDecision.objects.get()


def test_comment_is_trimmed(reviewer: User) -> None:
    application = ApplicationFactory.create(status=S.SUBMITTED)

    decide(application=application, outcome=O.APPROVE, comment="  Fine.\n", decided_by=reviewer)

    assert _decisions(application) == [(O.APPROVE, reviewer.pk, "Fine.")]


def test_approving_needs_no_comment(reviewer: User) -> None:
    application = ApplicationFactory.create(status=S.SUBMITTED)

    decide(application=application, outcome=O.APPROVE, decided_by=reviewer)

    assert _decisions(application) == [(O.APPROVE, reviewer.pk, "")]


# --- who may decide -------------------------------------------------------------


def test_user_without_the_permission_cannot_decide() -> None:
    application = ApplicationFactory.create(status=S.SUBMITTED)

    with pytest.raises(PermissionDenied, match=r"^Only reviewers can decide on applications\.$"):
        decide(application=application, outcome=O.APPROVE, decided_by=UserFactory.create())

    assert (_status(application), _decisions(application)) == (S.SUBMITTED, [])


@pytest.mark.parametrize("role", ["maintainer", "member"])
def test_reviewer_in_the_owning_team_cannot_decide(reviewer: User, role: str) -> None:
    application = ApplicationFactory.create(status=S.SUBMITTED)
    TeamMembershipFactory.create(team=application.owner_team, user=reviewer, role=role)

    with pytest.raises(
        PermissionDenied, match=r"^You can't review applications of a team you belong to\.$"
    ):
        decide(application=application, outcome=O.APPROVE, decided_by=reviewer)

    assert _status(application) == S.SUBMITTED


def test_superuser_in_the_owning_team_cannot_decide_either() -> None:
    superuser = UserFactory.create(is_superuser=True)
    application = ApplicationFactory.create(status=S.SUBMITTED, technical_contact=superuser)

    with pytest.raises(PermissionDenied, match="a team you belong to"):
        decide(application=application, outcome=O.APPROVE, decided_by=superuser)


@override_settings(APPROVALS_ALLOW_SELF_REVIEW=True)
def test_self_review_can_be_allowed_for_development(reviewer: User) -> None:
    application = ApplicationFactory.create(status=S.SUBMITTED)
    TeamMembershipFactory.create(team=application.owner_team, user=reviewer)

    decide(application=application, outcome=O.APPROVE, decided_by=reviewer)

    assert _status(application) == S.APPROVED


def test_reviewer_in_another_team_can_decide(reviewer: User) -> None:
    TeamMembershipFactory.create(user=reviewer)
    application = ApplicationFactory.create(status=S.SUBMITTED)

    decide(application=application, outcome=O.APPROVE, decided_by=reviewer)

    assert _status(application) == S.APPROVED


# --- what may be decided ----------------------------------------------------------


@pytest.mark.parametrize("comment", ["", "   "])
def test_rejecting_needs_a_comment(reviewer: User, comment: str) -> None:
    application = ApplicationFactory.create(status=S.SUBMITTED)

    with pytest.raises(ServiceError, match=r"^Explain this decision in a comment\.$") as info:
        decide(application=application, outcome=O.REJECT, comment=comment, decided_by=reviewer)

    assert info.value.field == "comment"
    assert _status(application) == S.SUBMITTED


@pytest.mark.parametrize(
    ("start", "outcome", "message"),
    [
        (S.DRAFT, O.APPROVE, "Approve applies to submitted applications; this one is draft."),
        (
            S.SUSPENDED,
            O.APPROVE,
            "Approve applies to submitted applications; this one is suspended.",
        ),
        (
            S.SUBMITTED,
            O.REINSTATE,
            "Reinstate applies to suspended applications; this one is submitted.",
        ),
        (
            S.DECOMMISSIONED,
            O.REOPEN,
            "Reopen applies to rejected applications; this one is decommissioned.",
        ),
    ],
)
def test_outcome_must_fit_the_status(
    reviewer: User, start: ApplicationStatus, outcome: Outcome, message: str
) -> None:
    application = ApplicationFactory.create(status=start)

    with pytest.raises(ConflictError) as info:
        decide(application=application, outcome=outcome, comment="Because.", decided_by=reviewer)

    assert info.value.message == message
    assert (_status(application), _decisions(application)) == (start, [])


@pytest.mark.parametrize(
    ("start", "outcome"), [(S.SUBMITTED, O.APPROVE), (S.SUSPENDED, O.REINSTATE)]
)
def test_approving_needs_an_active_contact(
    reviewer: User, start: ApplicationStatus, outcome: Outcome
) -> None:
    application = ApplicationFactory.create(status=start, technical_contact__is_active=False)

    with pytest.raises(
        ConflictError,
        match=r"^The application needs an active technical contact from its team first\.$",
    ):
        decide(application=application, outcome=outcome, decided_by=reviewer)

    assert _status(application) == start


def test_rejecting_does_not_need_an_active_contact(reviewer: User) -> None:
    application = ApplicationFactory.create(status=S.SUBMITTED, technical_contact__is_active=False)

    decide(application=application, outcome=O.REJECT, comment="Gone.", decided_by=reviewer)

    assert _status(application) == S.REJECTED


def test_decision_uses_the_saved_status_not_a_stale_copy(reviewer: User) -> None:
    stale = ApplicationFactory.create(status=S.SUBMITTED)
    Application.objects.filter(pk=stale.pk).update(status=S.DRAFT)

    with pytest.raises(ConflictError, match="this one is draft"):
        decide(application=stale, outcome=O.APPROVE, decided_by=reviewer)
