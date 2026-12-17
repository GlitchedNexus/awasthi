"""Feature: reviews need a signed-in client, and deciding needs the registry:review scope.

A decision an agent records names it in the application's history.
"""

import pytest
from django.apps import apps
from django.contrib.auth.models import Group
from django.urls import reverse
from rest_framework.test import APIClient

from registry.models import ApplicationStatus
from tests.conftest import TokenClient
from tests.registry.factories import ApplicationFactory
from tests.users.factories import OAuthClientFactory, issue_token
from users.models import User

pytestmark = pytest.mark.django_db

ApplicationEvent = apps.get_model("registry", "ApplicationEvent")

ENDPOINTS = [
    ("get", "v1:approvals:decision-list", {}),
    ("post", "v1:approvals:decision-list", {}),
    ("get", "v1:approvals:decision-detail", {"pk": 1}),
    ("get", "v1:approvals:review-queue-list", {}),
    ("get", "v1:users:agent-list", {}),
    ("delete", "v1:users:agent-detail", {"pk": 1}),
]
APPROVE = {"application": "billing-api", "outcome": "approve"}


@pytest.mark.parametrize(("method", "name", "kwargs"), ENDPOINTS)
def test_requests_without_a_token_are_refused(
    api_client: APIClient, method: str, name: str, kwargs: dict[str, object]
) -> None:
    # Given a client that isn't signed in (api_client)

    # When it calls the endpoint
    response = getattr(api_client, method)(reverse(name, kwargs=kwargs))

    # Then it is asked to authenticate
    assert response.status_code == 401
    assert response.json() == {"detail": "Authentication credentials were not provided."}


@pytest.mark.parametrize(
    ("scope", "method", "name", "kwargs", "missing"),
    [
        (
            "registry:read registry:write",
            "post",
            "v1:approvals:decision-list",
            {},
            "registry:review",
        ),
        ("registry:read", "delete", "v1:users:agent-detail", {"pk": 1}, "registry:write"),
    ],
)
def test_a_token_without_the_scope_is_refused(
    token_client: TokenClient,
    user: User,
    scope: str,
    method: str,
    name: str,
    kwargs: dict[str, object],
    missing: str,
) -> None:
    # Given a reviewer, a submitted application, and an app without the scope
    user.groups.add(Group.objects.get(name="Reviewers"))
    ApplicationFactory.create(code="billing-api", status=ApplicationStatus.SUBMITTED)

    # When the app calls the endpoint
    response = getattr(token_client(scope), method)(reverse(name, kwargs=kwargs), APPROVE)

    # Then it is refused for want of the scope
    assert response.status_code == 403
    assert response.json() == {"detail": f"This token doesn't have the {missing} scope."}


def test_an_agent_with_the_review_scope_decides_and_history_names_it(user: User) -> None:
    # Given a reviewer, a submitted application, and Claude allowed to review for them
    user.groups.add(Group.objects.get(name="Reviewers"))
    application = ApplicationFactory.create(code="billing-api", status=ApplicationStatus.SUBMITTED)
    claude = OAuthClientFactory.create(name="Claude")
    agent = APIClient()
    token = issue_token(user=user, scope="registry:review", application=claude)
    agent.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

    # When Claude approves it
    response = agent.post(reverse("v1:approvals:decision-list"), APPROVE)

    # Then it is approved, and the history says who, through which agent
    change = ApplicationEvent.objects.filter(pgh_obj_id=application.pk).latest("pgh_id")
    assert response.status_code == 201
    assert (change.status, change.pgh_context.metadata) == (
        "approved",
        {
            "user": user.pk,
            "url": "/api/v1/approvals/decisions/",
            "client": "Claude",
            "client_id": claude.client_id,
        },
    )
