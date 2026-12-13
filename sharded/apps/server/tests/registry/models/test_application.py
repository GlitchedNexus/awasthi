"""Tests for registry/models/application.py."""

import pytest
from django.core.exceptions import ValidationError
from django.db import DataError, IntegrityError
from django.db.models import ProtectedError

from registry.models import (
    Application,
    ApplicationStatus,
    Criticality,
    validate_code_not_reserved,
)
from tests.registry.factories import ApplicationFactory
from tests.teams.factories import TeamMembershipFactory
from tests.users.factories import UserFactory

pytestmark = pytest.mark.django_db

S = ApplicationStatus
NOT_DRAFT = [s for s in S if s != S.DRAFT]


def test_str_is_code() -> None:
    assert str(ApplicationFactory.build(code="billing-api")) == "billing-api"


def test_new_applications_are_drafts() -> None:
    application = Application.objects.create(
        code="billing-api",
        name="Billing API",
        owner_team=ApplicationFactory.create().owner_team,
        technical_contact=UserFactory.create(),
        criticality=Criticality.LOW,
    )

    assert application.status == S.DRAFT


# --- constraints --------------------------------------------------------------


def test_code_must_be_unique() -> None:
    ApplicationFactory.create(code="billing-api")

    with pytest.raises(IntegrityError, match="registry_application_code_unique"):
        ApplicationFactory.create(code="billing-api")


@pytest.mark.parametrize("code", ["", "Billing", "-billing", "billing-", "bill_ing", "bill.ing"])
def test_database_rejects_code_that_is_not_a_kubernetes_name(code: str) -> None:
    with pytest.raises(IntegrityError, match="registry_application_code_format"):
        ApplicationFactory.create(code=code)


@pytest.mark.parametrize("code", ["default", "kube-system", "kube-anything"])
def test_database_rejects_reserved_code(code: str) -> None:
    with pytest.raises(IntegrityError, match="registry_application_code_not_reserved"):
        ApplicationFactory.create(code=code)


@pytest.mark.parametrize("code", ["kube", "kubernetes", "defaults", "my-default"])
def test_codes_resembling_reserved_ones_are_allowed(code: str) -> None:
    assert ApplicationFactory.create(code=code).code == code


def test_code_is_at_most_50_characters() -> None:
    ApplicationFactory.create(code="a" * 50)

    with pytest.raises(DataError, match="value too long"):
        ApplicationFactory.create(code="b" * 51)


def test_database_rejects_empty_name() -> None:
    with pytest.raises(IntegrityError, match="registry_application_name_not_empty"):
        ApplicationFactory.create(name="")


def test_database_rejects_unknown_criticality() -> None:
    with pytest.raises(IntegrityError, match="registry_application_criticality_valid"):
        ApplicationFactory.create(criticality="")


def test_database_rejects_unknown_status() -> None:
    with pytest.raises(IntegrityError, match="registry_application_status_valid"):
        ApplicationFactory.create(status="live")


def test_team_with_applications_cannot_be_deleted() -> None:
    application = ApplicationFactory.create()

    with pytest.raises(ProtectedError, match="Application.owner_team"):
        application.owner_team.delete()


# --- triggers -----------------------------------------------------------------


def test_code_can_change_while_draft() -> None:
    application = ApplicationFactory.create(code="billing")
    application.code = "billing-api"

    application.save()
    application.refresh_from_db()

    assert application.code == "billing-api"


@pytest.mark.parametrize("status", NOT_DRAFT)
def test_database_refuses_to_change_code_after_draft(status: ApplicationStatus) -> None:
    application = ApplicationFactory.create(code="billing", status=status)
    application.code = "billing-api"

    with pytest.raises(IntegrityError, match="registry_application_code_immutable"):
        application.save()


def test_database_refuses_to_change_code_in_bulk_update() -> None:
    ApplicationFactory.create(code="billing", status=S.SUBMITTED)

    with pytest.raises(IntegrityError, match="registry_application_code_immutable"):
        Application.objects.filter(code="billing").update(code="billing-api")


def test_other_fields_can_change_after_draft() -> None:
    application = ApplicationFactory.create(status=S.APPROVED, name="Billing")
    application.name = "Billing API"

    application.save()
    application.refresh_from_db()

    assert application.name == "Billing API"


def test_draft_can_be_deleted() -> None:
    application = ApplicationFactory.create()

    application.delete()

    assert not Application.objects.filter(pk=application.pk).exists()


@pytest.mark.parametrize("status", NOT_DRAFT)
def test_database_refuses_to_delete_after_draft(status: ApplicationStatus) -> None:
    application = ApplicationFactory.create(status=status)

    with pytest.raises(IntegrityError, match="registry_application_delete_not_draft"):
        application.delete()


# --- validate_code_not_reserved -------------------------------------------------


@pytest.mark.parametrize("code", ["default", "kube-system"])
def test_validator_rejects_reserved_code(code: str) -> None:
    with pytest.raises(
        ValidationError, match=r"^\['This code is reserved by Kubernetes\.'\]$"
    ) as info:
        validate_code_not_reserved(code)

    assert info.value.code == "reserved_code"


@pytest.mark.parametrize("code", ["kube", "defaults", "billing"])
def test_validator_accepts_other_codes(code: str) -> None:
    assert validate_code_not_reserved(code) is None  # type: ignore[func-returns-value]  # raises if invalid


# --- lifecycle tables -----------------------------------------------------------


@pytest.mark.parametrize(
    ("status", "allowed"),
    [
        (S.DRAFT, {S.SUBMITTED}),
        (S.SUBMITTED, {S.DRAFT, S.APPROVED, S.REJECTED, S.CHANGES_REQUESTED}),
        (S.CHANGES_REQUESTED, {S.SUBMITTED}),
        (S.APPROVED, {S.SUSPENDED, S.DECOMMISSIONED}),
        (S.SUSPENDED, {S.APPROVED, S.DECOMMISSIONED}),
        (S.REJECTED, {S.DRAFT}),
        (S.DECOMMISSIONED, set()),
    ],
)
def test_allowed_status_changes(status: ApplicationStatus, allowed: set[str]) -> None:
    application = ApplicationFactory.build(status=status)

    assert {s for s in S if application.can_move_to(s)} == allowed


DETAILS = {"name", "description", "repository_url", "technical_contact"}


@pytest.mark.parametrize(
    ("status", "editable"),
    [
        (S.DRAFT, DETAILS | {"code", "criticality"}),
        (S.SUBMITTED, set()),
        (S.CHANGES_REQUESTED, DETAILS | {"criticality"}),
        (S.APPROVED, DETAILS),
        (S.SUSPENDED, DETAILS),
        (S.REJECTED, set()),
        (S.DECOMMISSIONED, set()),
    ],
)
def test_editable_fields_per_status(status: ApplicationStatus, editable: set[str]) -> None:
    assert ApplicationFactory.build(status=status).editable_fields() == editable


# --- Application.objects.needing_contact() --------------------------------------


def _needing_contact() -> list[str]:
    return list(Application.objects.needing_contact().values_list("code", flat=True))


def test_contact_who_is_an_active_member_is_fine() -> None:
    ApplicationFactory.create()

    assert _needing_contact() == []


def test_inactive_contact_needs_replacing() -> None:
    ApplicationFactory.create(code="billing", technical_contact__is_active=False)

    assert _needing_contact() == ["billing"]


def test_contact_who_left_the_team_needs_replacing() -> None:
    application = ApplicationFactory.create(code="billing", contact_is_member=False)
    # Other active members don't count: it's the contact who must be one.
    TeamMembershipFactory.create(team=application.owner_team)

    assert _needing_contact() == ["billing"]


def test_membership_of_another_team_does_not_count() -> None:
    application = ApplicationFactory.create(code="billing", contact_is_member=False)
    TeamMembershipFactory.create(user=application.technical_contact)

    assert _needing_contact() == ["billing"]


@pytest.mark.parametrize("status", [S.REJECTED, S.DECOMMISSIONED])
def test_closed_applications_need_no_contact(status: ApplicationStatus) -> None:
    ApplicationFactory.create(status=status, technical_contact__is_active=False)

    assert _needing_contact() == []
