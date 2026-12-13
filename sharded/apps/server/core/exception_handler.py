"""DRF exception handler that also answers ``core.exceptions.ServiceError``.

Set as ``REST_FRAMEWORK["EXCEPTION_HANDLER"]`` in ``config/settings/base.py``.
"""

from typing import Any

from rest_framework.response import Response
from rest_framework.views import exception_handler as drf_exception_handler
from rest_framework.views import set_rollback

from core.exceptions import ServiceError


def exception_handler(exc: Exception, context: dict[str, Any]) -> Response | None:
    """Answer a ``ServiceError`` with its status; leave everything else to DRF."""
    if not isinstance(exc, ServiceError):
        # DRF's handler never reads context, so mutating it changes nothing.
        return drf_exception_handler(exc, context)  # pragma: no mutate  # context unused
    # As DRF does for its own errors: undo the request's writes when
    # ATOMIC_REQUESTS is on, since the response reports a failure.
    set_rollback()
    if exc.field is None:
        return Response({"detail": exc.message}, status=exc.status_code)
    return Response({exc.field: [exc.message]}, status=exc.status_code)
