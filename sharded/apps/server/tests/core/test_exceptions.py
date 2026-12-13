from core.exceptions import ServiceError


def test_service_error_message_is_its_text() -> None:
    # Logs and tracebacks show str(error).
    assert str(ServiceError("Invalid value.", field="name")) == "Invalid value."
