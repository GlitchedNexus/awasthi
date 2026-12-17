from rest_framework.routers import SimpleRouter

from approvals.views import ApprovalDecisionViewSet, ReviewQueueViewSet

app_name = "approvals"

router = SimpleRouter()
router.register("decisions", ApprovalDecisionViewSet, basename="decision")
router.register("queue", ReviewQueueViewSet, basename="review-queue")

urlpatterns = router.urls
