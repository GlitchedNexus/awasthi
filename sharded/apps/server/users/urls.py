from rest_framework.routers import SimpleRouter

from users.views import ConnectedAgentViewSet, UserViewSet

app_name = "users"

router = SimpleRouter()
router.register("me/agents", ConnectedAgentViewSet, basename="agent")
router.register("", UserViewSet, basename="user")

urlpatterns = router.urls
