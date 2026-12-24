from rest_framework.routers import SimpleRouter

from environments.views import EnvironmentViewSet, PlacementViewSet

app_name = "environments"
router = SimpleRouter()
router.register(
    r"(?P<application_code>[^/.]+)/(?P<environment_code>[^/.]+)/placements",
    PlacementViewSet,
    basename="placement",
)
router.register(r"(?P<application_code>[^/.]+)", EnvironmentViewSet, basename="environment")
urlpatterns = router.urls
