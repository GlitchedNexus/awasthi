from rest_framework.routers import SimpleRouter

from registry.views import ApplicationViewSet

app_name = "registry"

router = SimpleRouter()
router.register("applications", ApplicationViewSet, basename="application")

urlpatterns = router.urls
