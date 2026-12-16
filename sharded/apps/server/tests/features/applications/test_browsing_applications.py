"""Feature: everyone sees the catalog; the owning team, reviewers and org admins see the rest.

The catalog is every application that was approved at some point (approved,
suspended, decommissioned). Drafts, reviews and rejections stay with the team.
"""

import pytest
from django.contrib.auth.models import Group
from django.urls import reverse
from pytest_django import DjangoAssertNumQueries
from rest_framework.test import APIClient

from registry.models import ApplicationStatus, Criticality
from teams.models import TeamRole
from tests.conftest import api_datetime
from tests.registry.factories import ApplicationFactory
from tests.teams.factories import TeamFactory, TeamMembershipFactory
from users.models import User

pytestmark = pytest.mark.django_db

S = ApplicationStatus
LIST = "v1:registry:application-list"


def _detail(code: str) -> str:
    return reverse("v1:registry:application-detail", kwargs={"code": code})


def _codes(client: APIClient, **params: str) -> list[str]:
    return [app["code"] for app in client.get(reverse(LIST), params).json()["results"]]


def _one_of_each_status_in_another_team() -> None:
    team = TeamFactory.create()
    for status in S:
        ApplicationFactory.create(
            code=f"their-{status.replace('_', '-')}", status=status, owner_team=team
        )


def test_outsiders_see_only_the_catalog(auth_client: APIClient) -> None:
    # Given applications in every status, in a team I'm not in
    _one_of_each_status_in_another_team()

    # When I list applications
    codes = _codes(auth_client)

    # Then I see those that were approved at some point
    assert codes == ["their-approved", "their-decommissioned", "their-suspended"]


@pytest.mark.parametrize("group", ["Reviewers", "Org admins"])
def test_reviewers_and_org_admins_see_everything(
    auth_client: APIClient, user: User, group: str
) -> None:
    # Given a reviewer or org admin (me), and applications in every status
    user.groups.add(Group.objects.get(name=group))
    _one_of_each_status_in_another_team()

    # When I list applications
    codes = _codes(auth_client)

    # Then I see all of them
    assert len(codes) == len(S)


def test_team_members_see_their_teams_drafts(auth_client: APIClient, user: User) -> None:
    # Given a draft of my team (I'm a member, not a maintainer), and another team's
    team = TeamMembershipFactory.create(user=user, role=TeamRole.MEMBER).team
    ApplicationFactory.create(code="ours", owner_team=team)
    ApplicationFactory.create(code="theirs")

    # When I list applications
    codes = _codes(auth_client)

    # Then I see my team's draft only
    assert codes == ["ours"]


def test_application_shows_what_i_may_do_with_it(auth_client: APIClient, user: User) -> None:
    # Given a draft of a team I maintain
    team = TeamMembershipFactory.create(
        user=user, role=TeamRole.MAINTAINER, team__slug="payments"
    ).team
    application = ApplicationFactory.create(
        code="billing-api",
        name="Billing API",
        owner_team=team,
        technical_contact__username="ada",
        repository_url="https://git.example.com/billing-api",
        criticality=Criticality.HIGH,
    )

    # When I look at it
    response = auth_client.get(_detail("billing-api"))

    # Then I see it, and that I may edit, submit or delete it
    contact = application.technical_contact
    assert response.status_code == 200
    assert response.json() == {
        "code": "billing-api",
        "name": "Billing API",
        "description": "",
        "owner_team": "payments",
        "technical_contact": {
            "id": contact.pk,
            "username": "ada",
            "first_name": "",
            "last_name": "",
            "is_active": True,
        },
        "repository_url": "https://git.example.com/billing-api",
        "criticality": "high",
        "status": "draft",
        "created_at": api_datetime(application.created_at),
        "updated_at": api_datetime(application.updated_at),
        "can": {
            "edit": True,
            "submit": True,
            "withdraw": False,
            "decommission": False,
            "delete": True,
        },
        "editable_fields": [
            "code",
            "criticality",
            "description",
            "name",
            "repository_url",
            "technical_contact",
        ],
    }


def test_others_may_look_but_not_change(auth_client: APIClient) -> None:
    # Given an approved application of a team I'm not in
    ApplicationFactory.create(code="billing-api", status=S.APPROVED)

    # When I look at it
    body = auth_client.get(_detail("billing-api")).json()

    # Then I may do nothing with it
    assert (body["can"], body["editable_fields"]) == (
        {"edit": False, "submit": False, "withdraw": False, "decommission": False, "delete": False},
        [],
    )


@pytest.mark.parametrize("code", ["hidden-draft", "nope"])
def test_hidden_and_unknown_applications_are_not_found(auth_client: APIClient, code: str) -> None:
    # Given a draft of a team I'm not in (and no application called "nope")
    ApplicationFactory.create(code="hidden-draft")

    # When I look for it
    response = auth_client.get(_detail(code))

    # Then it isn't found either way: nothing says the draft exists
    assert response.status_code == 404
    assert response.json() == {"detail": "No Application matches the given query."}


@pytest.mark.parametrize("applications", [1, 5])
def test_listing_takes_the_same_queries_however_many_there_are(
    auth_client: APIClient, django_assert_num_queries: DjangoAssertNumQueries, applications: int
) -> None:
    # Given some approved applications
    ApplicationFactory.create_batch(applications, status=S.APPROVED)

    # When I list them
    # Then my permissions (direct and through groups, loaded once), a count,
    # and the applications with their team and contact: none per application
    with django_assert_num_queries(4):
        response = auth_client.get(reverse(LIST))
    assert len(response.json()["results"]) == applications


@pytest.mark.parametrize(
    ("params", "codes"),
    [
        ({"status": "suspended"}, ["suspended"]),
        ({"owner_team": "payments"}, ["payments-app"]),
        ({"criticality": "high"}, ["critical"]),
        ({"search": "Ledger"}, ["ledger"]),
        ({"search": "pay"}, ["payments-app"]),
    ],
)
def test_applications_can_be_filtered_and_searched(
    auth_client: APIClient, params: dict[str, str], codes: list[str]
) -> None:
    # Given a few catalog applications
    approved = S.APPROVED
    ApplicationFactory.create(code="suspended", status=S.SUSPENDED)
    ApplicationFactory.create(code="payments-app", status=approved, owner_team__slug="payments")
    ApplicationFactory.create(code="critical", status=approved, criticality=Criticality.HIGH)
    ApplicationFactory.create(code="ledger", name="Ledger", status=approved)

    # When I filter or search
    found = _codes(auth_client, **params)

    # Then I get the matching ones
    assert found == codes


def test_managers_find_applications_needing_a_new_contact(
    auth_client: APIClient, user: User
) -> None:
    # Given my team's applications: one whose contact was deactivated, one fine
    team = TeamMembershipFactory.create(user=user, role=TeamRole.MAINTAINER).team
    ApplicationFactory.create(code="orphaned", owner_team=team, technical_contact__is_active=False)
    ApplicationFactory.create(code="fine", owner_team=team)

    # When I look for those needing a new contact
    found = _codes(auth_client, needs_contact="true")

    # Then I find the one to fix
    assert found == ["orphaned"]


def test_invalid_filter_is_rejected(auth_client: APIClient) -> None:
    # Given a client sending an unknown status

    # When it filters by it
    response = auth_client.get(reverse(LIST), {"status": "shipped"})

    # Then it is told what's wrong
    assert response.status_code == 400
    assert response.json() == {"status": ['"shipped" is not a valid choice.']}
