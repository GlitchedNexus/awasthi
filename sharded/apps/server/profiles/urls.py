from rest_framework.routers import SimpleRouter

from profiles.views import ResourceProfileViewSet

app_name = "profiles"
router = SimpleRouter()
router.register("", ResourceProfileViewSet, basename="profile")
urlpatterns = router.urls
