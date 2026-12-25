from rest_framework.routers import SimpleRouter

from deployments.views import ConfigRevisionViewSet

app_name = "deployments"
router = SimpleRouter()
router.register(
    r"(?P<application_code>[^/.]+)/revisions", ConfigRevisionViewSet, basename="revision"
)
urlpatterns = router.urls
