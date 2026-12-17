"""Tools for reviewers: their queue, and decisions (the REST API's /approvals/)."""

from typing import Annotated

from django.db.models import QuerySet
from pydantic import Field

from agents.tools.base import Tool, ToolResult, caller, page_of, serializer_context, valid
from approvals.models import Outcome
from approvals.serializers import ApprovalDecisionCreateSerializer, ReviewQueueEntrySerializer
from approvals.services import review_queue
from core.permissions import READ_SCOPE, REVIEW_SCOPE
from registry.models import Application

# Parameter defaults are marked "pragma: no mutate": the SDK reads them from the
# signature (for the input schema) and always passes every argument, so a
# changed default in mutmut's copy of a function is never used.


def _queue() -> QuerySet[Application]:
    user = caller().user
    return (
        review_queue(reviewer=user)
        .with_can_manage(user)
        .select_related("owner_team", "technical_contact")
    )


def my_review_queue(page: int = 1) -> ToolResult:  # pragma: no mutate  # default
    """List the submitted applications waiting for the user's decision, longest waiting first.

    Reviewers only. Leaves out their own teams' applications. Each lists the
    outcomes a decision on it may have.
    """
    return page_of(_queue(), page, ReviewQueueEntrySerializer)


def record_decision(
    application: Annotated[str, Field(description="The application's code.")],
    outcome: Annotated[str, Field(description=f"One of: {', '.join(Outcome.values)}.")],
    comment: Annotated[
        str, Field(description="Why. Required unless the outcome is approve or reinstate.")
    ] = "",  # pragma: no mutate  # default
) -> ToolResult:
    """Record a review decision as the user, which moves the application on.

    Reviewers only, and never on their own teams' applications. It can't be
    undone or edited: confirm with the user first.
    """
    serializer = ApprovalDecisionCreateSerializer(
        data={"application": application, "outcome": outcome, "comment": comment},
        context=serializer_context(),
    )
    valid(serializer)
    serializer.save()
    return dict(serializer.data)


TOOLS = [
    Tool(my_review_queue, READ_SCOPE, "My review queue", read_only=True),
    Tool(record_decision, REVIEW_SCOPE, "Decide on an application", destructive=True),
]
