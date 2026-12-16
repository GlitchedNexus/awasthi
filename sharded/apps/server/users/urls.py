from rest_framework.routers import SimpleRouter

from users.views import UserViewSet

app_name = "users"

router = SimpleRouter()
router.register("", UserViewSet, basename="user")

urlpatterns = router.urls
