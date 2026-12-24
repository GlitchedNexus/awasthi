from rest_framework.routers import SimpleRouter

from clusters.views import ClusterViewSet

app_name = "clusters"
router = SimpleRouter()
router.register("", ClusterViewSet, basename="cluster")
urlpatterns = router.urls
