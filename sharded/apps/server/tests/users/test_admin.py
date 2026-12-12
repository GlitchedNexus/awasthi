import pytest

from tests.users.factories import UserFactory
from users.admin import UserCreationForm

pytestmark = pytest.mark.django_db


def test_add_form_requires_email() -> None:
    form = UserCreationForm(data={"username": "new", "usable_password": "false"})

    assert not form.is_valid()
    assert "email" in form.errors


def test_add_form_rejects_email_differing_only_in_case() -> None:
    UserFactory.create(email="ada@example.com")
    form = UserCreationForm(
        data={"username": "new", "email": "ADA@example.com", "usable_password": "false"}
    )

    assert not form.is_valid()
    assert "A user with this email address already exists." in str(form.errors)


def test_add_form_creates_user() -> None:
    form = UserCreationForm(
        data={"username": "new", "email": "new@example.com", "usable_password": "false"}
    )

    assert form.is_valid(), form.errors
    assert form.save().email == "new@example.com"
