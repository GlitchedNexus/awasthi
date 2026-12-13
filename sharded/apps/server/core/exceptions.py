"""Errors that services raise when a business rule refuses an operation.

Services must not import DRF (IMP5), so they raise these instead of
``serializers.ValidationError``; ``core.exception_handler`` turns them into API
responses. Keep this module free of DRF too, so management commands and
background jobs can catch the same errors.

For "not allowed", raise Django's ``django.core.exceptions.PermissionDenied``,
which DRF already answers with 403.
"""

from typing import ClassVar


class ServiceError(Exception):
    """The request breaks a business rule. The API answers 400.

    Pass ``field`` when the error is about one input field, so the response
    matches a serializer's validation errors: ``{"<field>": ["<message>"]}``.
    Otherwise the response is ``{"detail": "<message>"}``.
    """

    status_code: ClassVar[int] = 400

    def __init__(self, message: str, *, field: str | None = None) -> None:
        super().__init__(message)
        self.message = message
        self.field = field


class NotFoundError(ServiceError):
    """Something the request refers to doesn't exist. The API answers 404."""

    status_code = 404


class ConflictError(ServiceError):
    """The request conflicts with the data's current state, such as a unique
    value someone else already holds. The API answers 409."""

    status_code = 409
