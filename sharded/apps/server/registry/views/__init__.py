"""Views for the registry app, one module per resource; re-export each view here."""

from registry.views.application import ApplicationViewSet

__all__ = ["ApplicationViewSet"]
