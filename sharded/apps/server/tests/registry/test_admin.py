"""Tests for registry/admin.py."""

import pytest
from django.contrib import admin
from django.contrib.auth.models import Permission
from django.http import HttpRequest
from django.test import Client, RequestFactory
from django.urls import reverse

from registry.admin import ApplicationAdmin
from registry.models import Application, ApplicationStatus
from tests.registry.factories import ApplicationFactory
from tests.users.factories import UserFactory
from users.models import User

pytestmark = pytest.mark.django_db

S = ApplicationStatus


@pytest.fixture
def application_admin() -> ApplicationAdmin:
    return ApplicationAdmin(Application, admin.site)


def _request(user: User) -> HttpRequest:
    request = RequestFactory().get("/")
    request.user = user
    return request


def test_status_is_read_only_when_adding(application_admin: ApplicationAdmin) -> None:
    assert application_admin.get_readonly_fields(RequestFactory().get("/")) == ("status",)


def test_code_is_editable_on_a_draft(application_admin: ApplicationAdmin) -> None:
    draft = ApplicationFactory.create()

    assert application_admin.get_readonly_fields(RequestFactory().get("/"), draft) == ("status",)


@pytest.mark.parametrize("status", [S.SUBMITTED, S.APPROVED, S.DECOMMISSIONED])
def test_code_is_read_only_after_draft(
    application_admin: ApplicationAdmin, status: ApplicationStatus
) -> None:
    application = ApplicationFactory.create(status=status)

    assert application_admin.get_readonly_fields(RequestFactory().get("/"), application) == (
        "status",
        "code",
    )


def test_only_drafts_can_be_deleted(application_admin: ApplicationAdmin, admin_user: User) -> None:
    request = _request(admin_user)

    assert (
        application_admin.has_delete_permission(request, None),
        application_admin.has_delete_permission(request, ApplicationFactory.create()),
        application_admin.has_delete_permission(
            request, ApplicationFactory.create(status=S.SUBMITTED)
        ),
    ) == (True, True, False)


def test_delete_permission_still_needs_the_django_permission(
    application_admin: ApplicationAdmin, user: User
) -> None:
    draft = ApplicationFactory.create()

    assert application_admin.has_delete_permission(_request(user), draft) is False


def test_bulk_delete_is_not_offered(admin_client: Client) -> None:
    ApplicationFactory.create()

    response = admin_client.get(reverse("admin:registry_application_changelist"))

    # "Delete selected" was the only action, so the actions menu is gone.
    assert response.context["action_form"] is None


def test_needs_contact_filter(admin_client: Client) -> None:
    ApplicationFactory.create(code="fine")
    ApplicationFactory.create(code="orphaned", technical_contact__is_active=False)
    url = reverse("admin:registry_application_changelist")

    filtered = admin_client.get(url, {"contact": "needed"})
    unfiltered = admin_client.get(url)

    assert [a.code for a in filtered.context["cl"].result_list] == ["orphaned"]
    assert [a.code for a in unfiltered.context["cl"].result_list] == ["fine", "orphaned"]


def test_needs_contact_filter_offers_one_choice(admin_client: Client) -> None:
    ApplicationFactory.create()

    response = admin_client.get(reverse("admin:registry_application_changelist"))

    needs_contact = response.context["cl"].filter_specs[-1]
    assert needs_contact.lookup_choices == [("needed", "Needs a new contact")]


def test_staff_without_delete_permission_can_list_applications(client: Client) -> None:
    # Django leaves "delete_selected" out for them; removing it must not fail.
    viewer = UserFactory.create(is_staff=True)
    viewer.user_permissions.add(
        Permission.objects.get(content_type__app_label="registry", codename="view_application")
    )
    client.force_login(viewer)
    ApplicationFactory.create(code="billing")

    response = client.get(reverse("admin:registry_application_changelist"))

    assert [a.code for a in response.context["cl"].result_list] == ["billing"]
