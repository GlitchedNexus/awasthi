"""Views for the core app, one module per resource; re-export each view here."""

from core.views.health import HealthView

__all__ = ["HealthView"]
