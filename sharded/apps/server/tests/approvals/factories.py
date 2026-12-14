import factory

from approvals.models import ApprovalDecision, Outcome
from registry.models import ApplicationStatus
from tests.registry.factories import ApplicationFactory
from tests.users.factories import UserFactory


class ApprovalDecisionFactory(factory.django.DjangoModelFactory[ApprovalDecision]):
    """A decision row, written directly: it doesn't change the application's status."""

    class Meta:
        model = ApprovalDecision

    application = factory.SubFactory(ApplicationFactory, status=ApplicationStatus.APPROVED)
    decided_by = factory.SubFactory(UserFactory)
    outcome = Outcome.APPROVE
    comment = ""
