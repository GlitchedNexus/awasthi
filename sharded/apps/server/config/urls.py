from django.contrib import admin
from django.contrib.auth import views as auth_views
from django.urls import URLPattern, URLResolver, include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView
from oauth2_provider import urls as oauth2_urls

# Version 1 of the API, one include per app: /api/v1/<app>/...
# Reverse its URLs as "v1:<app>:<name>".
api_v1: list[URLPattern | URLResolver] = [
    path("users/", include("users.urls")),
    path("clusters/", include("clusters.urls")),
    path("environments/", include("environments.urls")),
    path("provisioning/", include("provisioning.urls")),
    path("resource-profiles/", include("profiles.urls")),
    path("deployments/", include("deployments.urls")),
    path("teams/", include("teams.urls")),
    path("registry/", include("registry.urls")),
    path("approvals/", include("approvals.urls")),
]

# The OAuth authorization server. Only what clients need: no device flow, no
# self-service client registration (clients are registered in the admin).
oauth2_endpoint_names = {"authorize", "token", "revoke-token", "introspect"}
oauth2: list[URLPattern | URLResolver] = [
    # RFC 8414 / RFC 9728 metadata, at the origin's root as the RFCs require.
    *oauth2_urls.metadata_urlpatterns,
    path(
        "o/",
        include([p for p in oauth2_urls.base_urlpatterns if p.name in oauth2_endpoint_names]),
    ),
]

urlpatterns = [
    path("admin/", admin.site.urls),
    # Sign-in page for the OAuth authorization step.
    path("accounts/login/", auth_views.LoginView.as_view(), name="login"),
    path("accounts/logout/", auth_views.LogoutView.as_view(), name="logout"),
    path("", include((oauth2, "oauth2_provider"))),
    path("api/", include("core.urls")),
    path("api/v1/", include((api_v1, "v1"))),
    # OpenAPI schema and docs
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
]
