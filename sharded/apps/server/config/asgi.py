"""
ASGI config: the Django project, and the MCP server at /mcp (agents.server).

It exposes the ASGI callable as a module-level variable named ``application``.
Serve it with an ASGI server, e.g. ``uvicorn config.asgi:application``; the
WSGI entry point (config/wsgi.py) has no /mcp.
"""

import os

from django.conf import settings
from django.contrib.staticfiles.handlers import ASGIStaticFilesHandler
from django.core.asgi import get_asgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.prod")

django_application = get_asgi_application()
if settings.DEBUG:
    # What runserver does: serve the admin's CSS and JS in development.
    django_application = ASGIStaticFilesHandler(django_application)

# After Django is set up: the tools import models.
from agents.server import with_mcp  # noqa: E402

# Django types its handler with asgiref's event types, stricter than Starlette's.
application = with_mcp(django_application)  # type: ignore[arg-type]  # see above
