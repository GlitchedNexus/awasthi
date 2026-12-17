from django.conf import settings
from django.core.exceptions import PermissionDenied

from registry.models import Application, ApplicationStatus
from registry.models.application import ApplicationQuerySet
from teams.models import TeamMembership
from users.models import User


def review_queue(*, reviewer: User) -> ApplicationQuerySet:
    """The submitted applications ``reviewer`` may decide on, longest waiting first.

    Leaves out the reviewer's own teams' applications, which they can't decide
    on (``decide``), unless ``APPROVALS_ALLOW_SELF_REVIEW``.
    """
    if not reviewer.is_reviewer:
        raise PermissionDenied("Only reviewers have a review queue.")
    waiting = Application.objects.filter(status=ApplicationStatus.SUBMITTED)
    # Submitted applications can't be edited, so updated_at is when they were
    # submitted. pragma below: pk only breaks ties, so pages are stable.
    waiting = waiting.order_by("updated_at", "pk")  # pragma: no mutate  # see above
    if settings.APPROVALS_ALLOW_SELF_REVIEW:
        return waiting
    own_teams = TeamMembership.objects.filter(user=reviewer).values("team")
    return waiting.exclude(owner_team__in=own_teams)
