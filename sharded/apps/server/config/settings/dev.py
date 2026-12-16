"""Local development settings."""

from .base import *
from .base import OAUTH2_PROVIDER, REST_FRAMEWORK, env

DEBUG = True
SECRET_KEY = env("DJANGO_SECRET_KEY", "django-insecure-dev-only-key")

# Browsable API only in development.
REST_FRAMEWORK["DEFAULT_RENDERER_CLASSES"] = [
    "rest_framework.renderers.JSONRenderer",
    "rest_framework.renderers.BrowsableAPIRenderer",
]
# So the browsable API works after signing in at /accounts/login/. Production
# accepts only tokens; session requests aren't limited by scopes (core.permissions).
REST_FRAMEWORK["DEFAULT_AUTHENTICATION_CLASSES"] = [
    "core.authentication.OAuth2Authentication",
    "rest_framework.authentication.SessionAuthentication",
]

# A local web app (http://localhost:5173) may be an OAuth redirect target.
OAUTH2_PROVIDER["ALLOWED_REDIRECT_URI_SCHEMES"] = ["http", "https"]
OAUTH2_PROVIDER["ALLOWED_SCHEMES"] = ["http", "https"]

# Lets you approve your own team's applications while developing alone.
# Never enable outside development: reviews must come from another team.
APPROVALS_ALLOW_SELF_REVIEW = True
