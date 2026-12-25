from rest_framework.routers import SimpleRouter

from provisioning.views import NamespaceViewSet

app_name = "provisioning"
router = SimpleRouter()
router.register("namespaces", NamespaceViewSet, basename="namespace")
urlpatterns = router.urls
