from rest_framework.routers import SimpleRouter

from deployments.views import ConfigRevisionViewSet, DeploymentViewSet

app_name = "deployments"
router = SimpleRouter()
router.register(
    r"(?P<application_code>[^/.]+)/revisions", ConfigRevisionViewSet, basename="revision"
)
router.register(r"(?P<application_code>[^/.]+)/targets", DeploymentViewSet, basename="deployment")
urlpatterns = router.urls
