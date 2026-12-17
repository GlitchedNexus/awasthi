"""Feature: a reviewer's agent records decisions, if the reviewer allowed it to review."""

import pytest
from django.apps import apps
from django.contrib.auth.models import Group

from registry.models import Application, ApplicationStatus
from tests.agents.client import agent_token, call_tool, error_text
from tests.registry.factories import ApplicationFactory
from users.models import User

pytestmark = pytest.mark.django_db

ApplicationEvent = apps.get_model("registry", "ApplicationEvent")


def _reviewer(user: User) -> User:
    user.groups.add(Group.objects.get(name="Reviewers"))
    return user


def test_a_reviewers_agent_approves_and_history_names_it(user: User) -> None:
    # Given I'm a reviewer, a submitted application, and Claude allowed to review for me
    application = ApplicationFactory.create(code="billing-api", status=ApplicationStatus.SUBMITTED)
    token = agent_token(_reviewer(user), "registry:review")

    # When Claude approves it
    result = call_tool(
        token, "record_decision", {"application": "billing-api", "outcome": "approve"}
    )

    # Then it is approved, as my decision, and the history says it was Claude
    decision = result.structured_content or {}
    change = ApplicationEvent.objects.filter(pgh_obj_id=application.pk).latest("pgh_id")
    assert (decision["outcome"], decision["decided_by"]["username"]) == ("approve", user.username)
    assert Application.objects.get(code="billing-api").status == "approved"
    assert (change.pgh_context.metadata["tool"], change.pgh_context.metadata["client"]) == (
        "record_decision",
        "Claude",
    )


def test_a_reviewers_agent_explains_a_rejection(user: User) -> None:
    # Given I'm a reviewer, and a submitted application
    ApplicationFactory.create(code="billing-api", status=ApplicationStatus.SUBMITTED)
    token = agent_token(_reviewer(user), "registry:review")

    # When my agent rejects it, saying why
    result = call_tool(
        token,
        "record_decision",
        {"application": "billing-api", "outcome": "reject", "comment": "Use ledger-api."},
    )

    # Then the decision carries the reason
    decision = result.structured_content or {}
    assert (decision["outcome"], decision["comment"]) == ("reject", "Use ledger-api.")


def test_rejecting_through_an_agent_needs_a_comment(user: User) -> None:
    # Given I'm a reviewer, and a submitted application
    ApplicationFactory.create(code="billing-api", status=ApplicationStatus.SUBMITTED)
    token = agent_token(_reviewer(user), "registry:review")

    # When my agent rejects it without saying why
    result = call_tool(
        token, "record_decision", {"application": "billing-api", "outcome": "reject"}
    )

    # Then it is asked for a comment
    assert error_text(result) == (
        "Error executing tool record_decision: comment: Explain this decision in a comment."
    )


def test_an_agent_cant_review_for_someone_who_isnt_a_reviewer(user: User) -> None:
    # Given I'm not a reviewer, though my agent has the review scope
    ApplicationFactory.create(code="billing-api", status=ApplicationStatus.APPROVED)
    token = agent_token(user, "registry:review")

    # When it suspends an application
    result = call_tool(
        token,
        "record_decision",
        {"application": "billing-api", "outcome": "suspend", "comment": "Leaking data."},
    )

    # Then it is refused, as I would be
    assert error_text(result) == (
        "Error executing tool record_decision: Only reviewers can decide on applications."
    )
