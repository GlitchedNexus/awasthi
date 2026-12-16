"""Tests for approvals/admin.py."""

import pytest
from django.contrib import admin
from django.contrib.auth.models import Permission
from django.test import Client, RequestFactory
from django.urls import reverse

from approvals.admin import ApprovalDecisionAdmin
from approvals.models import ApprovalDecision, Outcome
from registry.models import Application, ApplicationStatus
from tests.approvals.factories import ApprovalDecisionFactory
from tests.registry.factories import ApplicationFactory
from tests.teams.factories import TeamMembershipFactory
from tests.users.factories import UserFactory
from users.models import User

pytestmark = pytest.mark.django_db

ADD_URL = "admin:approvals_approvaldecision_add"


def _post(client: Client, application: Application, outcome: Outcome, comment: str = "") -> object:
    return client.post(
        reverse(ADD_URL),
        {"application": application.pk, "outcome": outcome, "comment": comment},
    )


def _status(application: Application) -> str:
    application.refresh_from_db()
    return application.status


def test_reviewer_decides_through_the_admin(client: Client, reviewer: User) -> None:
    reviewer.is_staff = True
    reviewer.save()
    client.force_login(reviewer)
    application = ApplicationFactory.create(status=ApplicationStatus.SUBMITTED)

    response = _post(client, application, Outcome.APPROVE, "Looks good.")

    assert response.status_code == 302  # type: ignore[attr-defined]  # test response
    assert _status(application) == ApplicationStatus.APPROVED
    assert list(ApprovalDecision.objects.values_list("outcome", "decided_by", "comment")) == [
        (Outcome.APPROVE, reviewer.pk, "Looks good.")
    ]


def test_missing_comment_is_shown_on_the_comment_field(admin_client: Client) -> None:
    application = ApplicationFactory.create(status=ApplicationStatus.SUBMITTED)

    response = _post(admin_client, application, Outcome.REJECT)

    assert response.context["adminform"].form.errors == {  # type: ignore[attr-defined]  # test response
        "comment": ["Explain this decision in a comment."]
    }
    assert _status(application) == ApplicationStatus.SUBMITTED


def test_conflict_is_shown_as_a_form_error(admin_client: Client) -> None:
    application = ApplicationFactory.create(status=ApplicationStatus.DRAFT)

    response = _post(admin_client, application, Outcome.APPROVE)

    assert response.context["adminform"].form.errors == {  # type: ignore[attr-defined]  # test response
        "__all__": ["Approve applies to submitted applications; this one is draft."]
    }
    assert not ApprovalDecision.objects.exists()


def test_refusal_is_shown_as_a_form_error(client: Client) -> None:
    # Staff who may add decisions in the admin but aren't reviewers.
    staff = UserFactory.create(is_staff=True)
    staff.user_permissions.add(
        *Permission.objects.filter(
            content_type__app_label__in=["approvals", "registry"],
            codename__in=["add_approvaldecision", "view_application"],
        )
    )
    client.force_login(staff)
    application = ApplicationFactory.create(status=ApplicationStatus.SUBMITTED)

    response = _post(client, application, Outcome.APPROVE)

    assert response.context["adminform"].form.errors == {  # type: ignore[attr-defined]  # test response
        "__all__": ["Only reviewers can decide on applications."]
    }
    assert _status(application) == ApplicationStatus.SUBMITTED


def test_own_team_is_refused_for_superusers_too(admin_client: Client, admin_user: User) -> None:
    application = ApplicationFactory.create(status=ApplicationStatus.SUBMITTED)
    TeamMembershipFactory.create(team=application.owner_team, user=admin_user)

    response = _post(admin_client, application, Outcome.APPROVE)

    assert response.context["adminform"].form.errors == {  # type: ignore[attr-defined]  # test response
        "__all__": ["You can't review applications of a team you belong to."]
    }


def test_invalid_form_does_not_decide(admin_client: Client) -> None:
    application = ApplicationFactory.create(status=ApplicationStatus.SUBMITTED)

    response = _post(admin_client, application, "veto")  # type: ignore[arg-type]  # invalid on purpose

    assert list(response.context["adminform"].form.errors) == ["outcome"]  # type: ignore[attr-defined]  # test response
    assert _status(application) == ApplicationStatus.SUBMITTED


def test_decisions_cannot_be_changed_or_deleted(admin_user: User) -> None:
    decision_admin = ApprovalDecisionAdmin(ApprovalDecision, admin.site)
    request = RequestFactory().get("/")
    request.user = admin_user
    decision = ApprovalDecisionFactory.create()

    assert (
        decision_admin.has_change_permission(request, decision),
        decision_admin.has_delete_permission(request, decision),
    ) == (False, False)


def test_existing_decision_opens_read_only(admin_client: Client) -> None:
    decision = ApprovalDecisionFactory.create(comment="")

    response = admin_client.get(
        reverse("admin:approvals_approvaldecision_change", args=[decision.pk])
    )

    assert response.status_code == 200
    assert response.context["has_change_permission"] is False
