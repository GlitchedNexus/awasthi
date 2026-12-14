"""Tests for registry/services/application.py."""

import pytest
from django.core.exceptions import PermissionDenied

from approvals.models import Outcome
from core.exceptions import ConflictError, ServiceError
from registry.models import Application, ApplicationStatus, Criticality
from registry.services import (
    change_status,
    create_application,
    decommission_application,
    delete_application,
    submit_application,
    update_application,
    withdraw_application,
)
from teams.models import Team, TeamRole
from tests.approvals.factories import ApprovalDecisionFactory
from tests.registry.factories import ApplicationFactory
from tests.teams.factories import TeamFactory, TeamMembershipFactory
from tests.users.factories import UserFactory
from users.models import User

pytestmark = pytest.mark.django_db

S = ApplicationStatus
NOT_A_MANAGER = r"^Only those who can manage the owning team can manage its applications\.$"
BAD_CONTACT = r"^The technical contact must be an active member of the owning team\.$"
CODE_TAKEN = r"^An application with this code already exists\.$"


@pytest.fixture
def team() -> Team:
    return TeamFactory.create(slug="payments")


@pytest.fixture
def maintainer(team: Team) -> User:
    return TeamMembershipFactory.create(team=team, role=TeamRole.MAINTAINER).user


@pytest.fixture
def member(team: Team) -> User:
    return TeamMembershipFactory.create(team=team, role=TeamRole.MEMBER).user


def _application(team: Team, status: ApplicationStatus = S.DRAFT, **kwargs: object) -> Application:
    return ApplicationFactory.create(owner_team=team, status=status, **kwargs)


def _status(application: Application) -> str:
    application.refresh_from_db()
    return application.status


# --- create_application --------------------------------------------------------


def test_maintainer_registers_a_draft(team: Team, maintainer: User, member: User) -> None:
    application = create_application(
        code="billing-api",
        name="Billing API",
        owner_team=team,
        technical_contact=member,
        criticality=Criticality.HIGH,
        description="Invoices.",
        repository_url="https://git.example.com/billing",
        actor=maintainer,
    )

    assert Application.objects.values(
        "code",
        "name",
        "owner_team",
        "technical_contact",
        "criticality",
        "description",
        "repository_url",
        "status",
    ).get(pk=application.pk) == {
        "code": "billing-api",
        "name": "Billing API",
        "owner_team": team.pk,
        "technical_contact": member.pk,
        "criticality": "high",
        "description": "Invoices.",
        "repository_url": "https://git.example.com/billing",
        "status": "draft",
    }


def test_description_and_repository_are_optional(team: Team, maintainer: User) -> None:
    application = create_application(
        code="billing-api",
        name="Billing API",
        owner_team=team,
        technical_contact=maintainer,
        criticality=Criticality.LOW,
        actor=maintainer,
    )

    assert (application.description, application.repository_url) == ("", "")


def _create(team: Team, *, actor: User, contact: User, code: str = "billing-api") -> Application:
    return create_application(
        code=code,
        name="Billing API",
        owner_team=team,
        technical_contact=contact,
        criticality=Criticality.LOW,
        actor=actor,
    )


def test_member_cannot_register(team: Team, member: User) -> None:
    with pytest.raises(PermissionDenied, match=NOT_A_MANAGER):
        _create(team, actor=member, contact=member)

    assert not Application.objects.exists()


def test_contact_must_belong_to_the_team(team: Team, maintainer: User) -> None:
    outsider = TeamMembershipFactory.create().user

    with pytest.raises(ServiceError, match=BAD_CONTACT) as info:
        _create(team, actor=maintainer, contact=outsider)

    assert info.value.field == "technical_contact"


def test_contact_must_be_active(team: Team, maintainer: User) -> None:
    inactive = TeamMembershipFactory.create(team=team, user__is_active=False).user

    with pytest.raises(ServiceError, match=BAD_CONTACT):
        _create(team, actor=maintainer, contact=inactive)


def test_taken_code_is_a_conflict_on_the_code_field(team: Team, maintainer: User) -> None:
    ApplicationFactory.create(code="billing-api", status=S.DECOMMISSIONED)

    with pytest.raises(ConflictError, match=CODE_TAKEN) as info:
        _create(team, actor=maintainer, contact=maintainer)

    assert info.value.field == "code"


# --- update_application ----------------------------------------------------------


def test_maintainer_edits_a_draft(team: Team, maintainer: User, member: User) -> None:
    application = _application(team, code="billing")

    update_application(
        application=application,
        actor=maintainer,
        code="billing-api",
        name="Billing API",
        description="Invoices.",
        repository_url="https://git.example.com/billing",
        technical_contact=member,
        criticality=Criticality.HIGH,
    )

    application.refresh_from_db()
    assert (
        application.code,
        application.name,
        application.description,
        application.repository_url,
        application.technical_contact,
        application.criticality,
    ) == (
        "billing-api",
        "Billing API",
        "Invoices.",
        "https://git.example.com/billing",
        member,
        "high",
    )


def test_fields_left_out_are_unchanged(team: Team, maintainer: User) -> None:
    application = _application(team, name="Billing", description="Invoices.")

    update_application(application=application, actor=maintainer, name="Billing API")

    application.refresh_from_db()
    assert (application.name, application.description) == ("Billing API", "Invoices.")


def test_description_can_be_cleared(team: Team, maintainer: User) -> None:
    application = _application(team, description="Invoices.")

    update_application(application=application, actor=maintainer, description="")

    application.refresh_from_db()
    assert application.description == ""


def test_details_can_change_after_approval(team: Team, maintainer: User) -> None:
    application = _application(team, S.APPROVED, name="Billing")

    returned = update_application(application=application, actor=maintainer, name="Billing API")

    assert returned.name == "Billing API"


@pytest.mark.parametrize(
    ("status", "field", "value"),
    [
        (S.SUBMITTED, "name", "Renamed"),
        (S.APPROVED, "code", "renamed"),
        (S.APPROVED, "criticality", Criticality.HIGH),
        (S.CHANGES_REQUESTED, "code", "renamed"),
        (S.DECOMMISSIONED, "description", "Gone."),
    ],
)
def test_fields_locked_in_a_status_cannot_change(
    team: Team, maintainer: User, status: ApplicationStatus, field: str, value: object
) -> None:
    application = _application(team, status, code="billing", criticality=Criticality.LOW)

    with pytest.raises(ConflictError, match=r"^Can't be changed while the application is ") as info:
        update_application(application=application, actor=maintainer, **{field: value})  # type: ignore[arg-type]  # parametrized field

    assert info.value.field == field


def test_locked_field_message_names_the_status(team: Team, maintainer: User) -> None:
    application = _application(team, S.CHANGES_REQUESTED)

    with pytest.raises(
        ConflictError, match=r"^Can't be changed while the application is changes requested\.$"
    ):
        update_application(application=application, actor=maintainer, code="renamed")


def test_sending_an_unchanged_locked_field_is_fine(team: Team, maintainer: User) -> None:
    application = _application(team, S.APPROVED, code="billing", name="Billing")

    update_application(application=application, actor=maintainer, code="billing", name="Renamed")

    application.refresh_from_db()
    assert (application.code, application.name) == ("billing", "Renamed")


def test_member_cannot_edit(team: Team, member: User) -> None:
    application = _application(team, name="Billing")

    with pytest.raises(PermissionDenied, match=NOT_A_MANAGER):
        update_application(application=application, actor=member, name="Renamed")


def test_new_code_must_be_free(team: Team, maintainer: User) -> None:
    ApplicationFactory.create(code="taken")
    application = _application(team)

    with pytest.raises(ConflictError, match=CODE_TAKEN):
        update_application(application=application, actor=maintainer, code="taken")


def test_new_contact_must_be_an_active_member(team: Team, maintainer: User) -> None:
    application = _application(team)

    with pytest.raises(ServiceError, match=BAD_CONTACT):
        update_application(
            application=application, actor=maintainer, technical_contact=UserFactory.create()
        )


def test_unchanged_contact_is_not_checked_again(team: Team, maintainer: User) -> None:
    # The contact has since been deactivated; editing something else still works.
    application = _application(team, technical_contact__is_active=False)

    update_application(
        application=application,
        actor=maintainer,
        technical_contact=application.technical_contact,
        name="Renamed",
    )

    application.refresh_from_db()
    assert application.name == "Renamed"


def test_edit_checks_the_saved_status_not_a_stale_copy(team: Team, maintainer: User) -> None:
    stale = _application(team)
    Application.objects.filter(pk=stale.pk).update(status=S.SUBMITTED)

    with pytest.raises(ConflictError):
        update_application(application=stale, actor=maintainer, name="Renamed")


# --- lifecycle -----------------------------------------------------------------


@pytest.mark.parametrize("status", [S.DRAFT, S.CHANGES_REQUESTED])
def test_maintainer_submits(team: Team, maintainer: User, status: ApplicationStatus) -> None:
    application = _application(team, status)

    returned = submit_application(application=application, actor=maintainer)

    assert (returned.status, _status(application)) == (S.SUBMITTED, S.SUBMITTED)


def test_cannot_submit_twice(team: Team, maintainer: User) -> None:
    application = _application(team, S.SUBMITTED)

    with pytest.raises(
        ConflictError, match=r"^Can't move an application from submitted to submitted\.$"
    ):
        submit_application(application=application, actor=maintainer)


def test_cannot_submit_without_an_active_contact(team: Team, maintainer: User) -> None:
    application = _application(team, technical_contact__is_active=False)

    with pytest.raises(ServiceError, match=BAD_CONTACT):
        submit_application(application=application, actor=maintainer)

    assert _status(application) == S.DRAFT


def test_maintainer_withdraws_a_submission(team: Team, maintainer: User) -> None:
    application = _application(team, S.SUBMITTED)

    withdraw_application(application=application, actor=maintainer)

    assert _status(application) == S.DRAFT


@pytest.mark.parametrize("status", [S.DRAFT, S.APPROVED, S.REJECTED])
def test_only_submitted_applications_can_be_withdrawn(
    team: Team, maintainer: User, status: ApplicationStatus
) -> None:
    # Rejected -> draft exists, but reopening is for reviewers (change_status).
    application = _application(team, status)
    expected = (
        rf"^Only submitted applications can be withdrawn; this one is {status.label.lower()}\.$"
    )

    with pytest.raises(ConflictError, match=expected):
        withdraw_application(application=application, actor=maintainer)

    assert _status(application) == status


@pytest.mark.parametrize("status", [S.APPROVED, S.SUSPENDED])
def test_maintainer_decommissions(team: Team, maintainer: User, status: ApplicationStatus) -> None:
    application = _application(team, status)

    decommission_application(application=application, actor=maintainer)

    assert _status(application) == S.DECOMMISSIONED


def test_cannot_decommission_a_draft(team: Team, maintainer: User) -> None:
    application = _application(team)

    with pytest.raises(ConflictError, match="from draft to decommissioned"):
        decommission_application(application=application, actor=maintainer)


@pytest.mark.parametrize(
    "act", [submit_application, withdraw_application, decommission_application]
)
def test_member_cannot_change_the_lifecycle(team: Team, member: User, act: object) -> None:
    application = _application(team, S.SUBMITTED)

    with pytest.raises(PermissionDenied, match=NOT_A_MANAGER):
        act(application=application, actor=member)  # type: ignore[operator]  # parametrized service

    assert _status(application) == S.SUBMITTED


def test_org_admin_manages_any_teams_applications(team: Team) -> None:
    superuser = UserFactory.create(is_superuser=True)
    application = _application(team)

    submit_application(application=application, actor=superuser)

    assert _status(application) == S.SUBMITTED


# --- delete_application ---------------------------------------------------------


def test_maintainer_deletes_a_draft(team: Team, maintainer: User) -> None:
    application = _application(team)

    delete_application(application=application, actor=maintainer)

    assert not Application.objects.filter(pk=application.pk).exists()


def test_only_drafts_can_be_deleted(team: Team, maintainer: User) -> None:
    application = _application(team, S.REJECTED)

    with pytest.raises(ConflictError, match=r"^Only draft applications can be deleted\.$"):
        delete_application(application=application, actor=maintainer)


def test_reviewed_draft_cannot_be_deleted(team: Team, maintainer: User) -> None:
    # A rejected application reopened as a draft keeps its review history.
    application = _application(team, S.DRAFT)
    ApprovalDecisionFactory.create(
        application=application, outcome=Outcome.REOPEN, comment="Retry."
    )

    with pytest.raises(
        ConflictError, match=r"^Applications that have been reviewed can't be deleted\.$"
    ):
        delete_application(application=application, actor=maintainer)

    assert Application.objects.filter(pk=application.pk).exists()


def test_member_cannot_delete(team: Team, member: User) -> None:
    application = _application(team)

    with pytest.raises(PermissionDenied, match=NOT_A_MANAGER):
        delete_application(application=application, actor=member)

    assert Application.objects.filter(pk=application.pk).exists()


# --- change_status (for approvals) -----------------------------------------------


@pytest.mark.parametrize(
    ("start", "end"),
    [
        (S.SUBMITTED, S.APPROVED),
        (S.SUBMITTED, S.REJECTED),
        (S.SUBMITTED, S.CHANGES_REQUESTED),
        (S.APPROVED, S.SUSPENDED),
        (S.SUSPENDED, S.APPROVED),
        (S.REJECTED, S.DRAFT),
    ],
)
def test_change_status_follows_the_lifecycle(
    team: Team, start: ApplicationStatus, end: ApplicationStatus
) -> None:
    application = _application(team, start)

    returned = change_status(application=application, status=end)

    assert (returned.status, _status(application)) == (end, end)


def test_change_status_refuses_other_changes(team: Team) -> None:
    application = _application(team, S.DRAFT)

    with pytest.raises(
        ConflictError, match=r"^Can't move an application from draft to approved\.$"
    ):
        change_status(application=application, status=S.APPROVED)

    assert _status(application) == S.DRAFT
