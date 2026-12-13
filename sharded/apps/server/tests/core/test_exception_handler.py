from typing import Any

import pytest
from django.db import connection, transaction
from rest_framework.exceptions import NotFound
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.test import APIRequestFactory
from rest_framework.views import APIView

from core.exceptions import ConflictError, NotFoundError, ServiceError


class RaisingView(APIView):
    """Raises ``error``, so the response shows what the configured handler does."""

    permission_classes = [AllowAny]
    authentication_classes = []
    error: Exception = ServiceError("unset")

    def get(self, request: Request) -> Response:
        raise self.error


def get_response(error: Exception) -> Response:
    view = RaisingView.as_view(error=error)
    response: Response = view(APIRequestFactory().get("/"))
    return response


@pytest.mark.parametrize(
    ("error_class", "field", "status", "body"),
    [
        (ServiceError, None, 400, {"detail": "Invalid value."}),
        (ServiceError, "name", 400, {"name": ["Invalid value."]}),
        (NotFoundError, None, 404, {"detail": "Invalid value."}),
        (ConflictError, None, 409, {"detail": "Invalid value."}),
        (ConflictError, "name", 409, {"name": ["Invalid value."]}),
    ],
)
def test_service_errors_become_responses(
    error_class: type[ServiceError], field: str | None, status: int, body: dict[str, Any]
) -> None:
    # Built inside the test, not in parametrize, so mutation testing sees the
    # constructor run under it.
    response = get_response(error_class("Invalid value.", field=field))

    assert response.status_code == status
    assert response.data == body


def test_other_errors_are_left_to_drf() -> None:
    response = get_response(NotFound())

    assert response.status_code == 404
    assert response.data == {"detail": "Not found."}


@pytest.mark.django_db
def test_service_error_rolls_back_atomic_request(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setitem(connection.settings_dict, "ATOMIC_REQUESTS", True)

    with transaction.atomic():
        get_response(ServiceError("Invalid value."))

        assert transaction.get_rollback()
