"""Views for the approvals app, one module per resource; re-export each view here."""

from approvals.views.approval_decision import ApprovalDecisionViewSet
from approvals.views.review_queue import ReviewQueueViewSet

__all__ = ["ApprovalDecisionViewSet", "ReviewQueueViewSet"]
