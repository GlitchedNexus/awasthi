"""Local development settings."""

from .base import *
from .base import REST_FRAMEWORK, env

DEBUG = True
SECRET_KEY = env("DJANGO_SECRET_KEY", "django-insecure-dev-only-key")

# Browsable API only in development.
REST_FRAMEWORK["DEFAULT_RENDERER_CLASSES"] = [
    "rest_framework.renderers.JSONRenderer",
    "rest_framework.renderers.BrowsableAPIRenderer",
]

# Lets you approve your own team's applications while developing alone.
# Never enable outside development: reviews must come from another team.
APPROVALS_ALLOW_SELF_REVIEW = True
