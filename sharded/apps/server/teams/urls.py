from rest_framework.routers import SimpleRouter

from teams.views import TeamMembershipViewSet, TeamViewSet

app_name = "teams"

router = SimpleRouter()
router.register(r"(?P<team_slug>[^/.]+)/members", TeamMembershipViewSet, basename="team-membership")
router.register("", TeamViewSet, basename="team")

urlpatterns = router.urls
