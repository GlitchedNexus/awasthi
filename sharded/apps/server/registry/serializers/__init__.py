"""Serializers for the registry app, one module per resource."""

from registry.serializers.application import (
    ApplicationCanSerializer,
    ApplicationCreateSerializer,
    ApplicationFilterSerializer,
    ApplicationSerializer,
    ApplicationUpdateSerializer,
)

__all__ = [
    "ApplicationCanSerializer",
    "ApplicationCreateSerializer",
    "ApplicationFilterSerializer",
    "ApplicationSerializer",
    "ApplicationUpdateSerializer",
]
