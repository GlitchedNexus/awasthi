"""Settings shared by every environment.

Environment-specific modules (dev, test, prod) import everything from here and
override what differs. Values that change between deployments come from
environment variables, optionally set in ``.env`` (see below).
"""

import os
from pathlib import Path

import django_stubs_ext
from dotenv import load_dotenv

# Lets generic Django classes (e.g. UserAdmin[User]) be subscripted at runtime.
django_stubs_ext.monkeypatch()

BASE_DIR = Path(__file__).resolve().parent.parent.parent

# Read apps/server/.env, if present, into the environment. Variables that are
# already set (shell, CI, `make X=...`, the deployment platform) win over it.
load_dotenv(BASE_DIR / ".env", override=False)


def env(name: str, default: str = "") -> str:
    return os.environ.get(name, default)


def env_bool(name: str, default: bool = False) -> bool:
    return env(name, str(default)).lower() in {"1", "true", "yes", "on"}


def env_list(name: str, default: str = "") -> list[str]:
    return [item.strip() for item in env(name, default).split(",") if item.strip()]


DEBUG = False
SECRET_KEY = env("DJANGO_SECRET_KEY")
ALLOWED_HOSTS = env_list("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1")

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # Third party
    "rest_framework",
    "drf_spectacular",
    "pgtrigger",
    "pghistory",
    "pghistory.admin",
    "corsheaders",
    # Local
    "core",
    "users",
    "teams",
    "registry",
    "approvals",
    "clusters",
    "profiles",
    "environments",
    "provisioning",
    "deployments",
    "agents",
    # After our apps, so templates in them override its own (the consent page,
    # users/templates/oauth2_provider/authorize.html).
    "oauth2_provider",
]

AUTH_USER_MODEL = "users.User"

MIDDLEWARE = [
    # First, so CORS headers are added to every response, errors included.
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    # Records who made each change, and through which URL (core.history).
    "pghistory.middleware.HistoryMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

# ---------------------------------------------------------------------------
# Database (PostgreSQL; locally provided by compose.yaml)
# ---------------------------------------------------------------------------

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": env("POSTGRES_DB", "sharded"),
        "USER": env("POSTGRES_USER", "sharded"),
        "PASSWORD": env("POSTGRES_PASSWORD", "sharded"),
        "HOST": env("POSTGRES_HOST", "127.0.0.1"),
        "PORT": env("POSTGRES_PORT", "5432"),
        "CONN_MAX_AGE": int(env("POSTGRES_CONN_MAX_AGE", "60")),
        "CONN_HEALTH_CHECKS": True,
    }
}

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# ---------------------------------------------------------------------------
# Django REST framework
# ---------------------------------------------------------------------------

REST_FRAMEWORK = {
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    # OAuth 2.1 bearer tokens only (README "API authentication").
    "DEFAULT_AUTHENTICATION_CLASSES": ["core.authentication.OAuth2Authentication"],
    # Signed in, and the token has the scope the request needs (core.permissions).
    # A view that sets its own permission_classes keeps both (tests/test_project.py).
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
        "core.permissions.HasTokenScope",
    ],
    # /api/v1/... is included under the "v1" namespace (config/urls.py).
    "DEFAULT_VERSIONING_CLASS": "rest_framework.versioning.NamespaceVersioning",
    "ALLOWED_VERSIONS": ["v1"],
    # The version the OpenAPI docs describe unless asked for another.
    "DEFAULT_VERSION": "v1",
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 50,
    # Also answers core.exceptions.ServiceError, which services raise.
    "EXCEPTION_HANDLER": "core.exception_handler.exception_handler",
}

# ---------------------------------------------------------------------------
# drf-spectacular (OpenAPI)
# ---------------------------------------------------------------------------

SPECTACULAR_SETTINGS = {
    "TITLE": "Sharded API",
    "DESCRIPTION": "Sharded server API.",
    "VERSION": "0.1.0",
    "SERVE_INCLUDE_SCHEMA": False,
    # Strip the version too, so operations are tagged by app ("users"), not "v1".
    "SCHEMA_PATH_PREFIX": r"/api(/v[0-9]+)?",
    # One name per choice set that several fields use, rather than one per field.
    "ENUM_NAME_OVERRIDES": {"OutcomeEnum": "approvals.models.Outcome"},
}

# ---------------------------------------------------------------------------
# OAuth 2.1 (django-oauth-toolkit): this server issues the API's tokens
# ---------------------------------------------------------------------------

# Where the authorization page sends people who aren't signed in.
LOGIN_URL = "login"

OAUTH2_PROVIDER = {
    # What a token lets a client do for its user, on top of the user's own
    # permissions. The names are also in core.permissions; keep them in step.
    "SCOPES": {
        "registry:read": "See teams and applications, as you can",
        "registry:write": "Change teams and applications you manage, as you",
        "registry:review": "Record review decisions (approve, reject, suspend...) as you",
    },
    # Read-only unless the client asks for more; never review by default.
    "DEFAULT_SCOPES": ["registry:read"],
    "READ_SCOPE": "registry:read",
    "WRITE_SCOPE": "registry:write",
    # Short-lived access tokens; refresh tokens rotate, and reusing an old one
    # revokes the whole family (a sign it was stolen).
    "ACCESS_TOKEN_EXPIRE_SECONDS": 15 * 60,
    "REFRESH_TOKEN_EXPIRE_SECONDS": 30 * 24 * 60 * 60,
    "ROTATE_REFRESH_TOKEN": True,
    "REFRESH_TOKEN_REUSE_PROTECTION": True,
    "PKCE_REQUIRED": True,
    # Sign-in codes go to https redirect URIs, or to http ones on the user's
    # own machine (127.0.0.1, ::1 or localhost), where command-line agents
    # listen on a port they pick at sign-in (RFC 8252).
    # core.oauth2_validator refuses any other http redirect.
    "OAUTH2_VALIDATOR_CLASS": "core.oauth2_validator.OAuth2Validator",
    "ALLOWED_REDIRECT_URI_SCHEMES": ["http", "https"],
    # Any port for localhost too, not only the IP literals: many native
    # clients register http://localhost/callback and listen on a port they pick.
    "ALLOW_LOCALHOST_LOOPBACK": True,
    "ALLOWED_SCHEMES": ["https"],
    "OAUTH2_PROTECTED_RESOURCE_NAME": "Sharded API",
    # Agents (MCP clients) register themselves: their client_id is an https URL
    # of a metadata document this server fetches (Client ID Metadata Documents,
    # which MCP prefers to dynamic registration, left off). Anyone may register;
    # nothing happens until a user allows the agent on the consent page.
    "CIMD_ENABLED": True,
    # RFC 9700 (OAuth security best practice), ahead of DOT 4.0's defaults:
    # no implicit or password grants, S256 PKCE only, tokens only in the
    # Authorization header, "iss" in authorization responses, tokens stored
    # hashed, and `check --deploy` errors (not warnings) on unsafe settings.
    "COMPLIANT_BCP_RFC9700_IMPLICIT_GRANT": True,
    "COMPLIANT_BCP_RFC9700_PASSWORD_GRANT": True,
    "COMPLIANT_BCP_RFC9700_PKCE_METHOD": True,
    "COMPLIANT_BCP_RFC9700_ACCESS_TOKEN_TRANSPORT": True,
    "COMPLIANT_BCP_RFC9700_AUTHZ_RESPONSE_ISS": True,
    "COMPLIANT_BCP_RFC9700_TOKEN_STORAGE": True,
    "COMPLIANT_BCP_RFC9700_REFRESH_TOKEN": True,
    # Off only because http redirects are allowed above; the validator keeps
    # them to loopback hosts, which RFC 9700 section 2.1 permits.
    "COMPLIANT_BCP_RFC9700_REDIRECT_URI_SCHEME": False,
    "COMPLIANT_BCP_RFC9700_REDIRECT_URI_MATCHING": True,
    "COMPLIANT_BCP_RFC9700_PKCE_REQUIRED": True,
}

# DOT's deploy check warns that http redirect URIs are allowed; they are, but
# only to loopback hosts (see OAUTH2_PROVIDER above).
SILENCED_SYSTEM_CHECKS = ["oauth2_provider.W008"]

# ---------------------------------------------------------------------------
# CORS: the web app runs on another origin
# ---------------------------------------------------------------------------

# Origins (scheme://host[:port]) whose pages may call the API, e.g. the web
# app's. No credentials: requests carry a bearer token, not cookies.
CORS_ALLOWED_ORIGINS = env_list("CORS_ALLOWED_ORIGINS")
CORS_URLS_REGEX = r"^/(api|o)/|^/\.well-known/"

# --- Approvals ----------------------------------------------------------------

# Whether reviewers may decide on applications of a team they belong to.
# Off everywhere except dev.py, so one person can try the whole flow locally.
APPROVALS_ALLOW_SELF_REVIEW = False
