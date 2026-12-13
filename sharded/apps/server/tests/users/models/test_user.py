"""Tests for users/models/user.py: the User model and EmailRequiredUserManager."""

import pytest
from django.contrib.auth import get_user_model
from django.db import IntegrityError

from tests.users.factories import UserFactory
from users.models import User


def test_auth_user_model_is_custom() -> None:
    assert get_user_model() is User


@pytest.mark.django_db
def test_str_is_username() -> None:
    assert str(UserFactory.create(username="ada")) == "ada"


@pytest.mark.django_db
def test_email_must_be_unique() -> None:
    UserFactory.create(email="taken@example.com")

    with pytest.raises(IntegrityError, match="users_user_email_ci_unique"):
        UserFactory.create(email="taken@example.com")


@pytest.mark.django_db
def test_email_uniqueness_ignores_case() -> None:
    UserFactory.create(email="Ada@Example.com")

    with pytest.raises(IntegrityError, match="users_user_email_ci_unique"):
        UserFactory.create(email="ada@example.com")


@pytest.mark.django_db
def test_email_keeps_its_original_case() -> None:
    user = UserFactory.create(email="Ada.Lovelace@example.com")

    user.refresh_from_db()
    assert user.email == "Ada.Lovelace@example.com"


@pytest.mark.django_db
def test_database_rejects_empty_email() -> None:
    # Bypasses the manager entirely: the check constraint must still catch it.
    with pytest.raises(IntegrityError, match="users_user_email_not_empty"):
        User.objects.create(username="raw", email="")


@pytest.mark.django_db
def test_database_rejects_null_email() -> None:
    with pytest.raises(IntegrityError, match='null value in column "email"'):
        User.objects.create(username="raw", email=None)  # type: ignore[misc]  # deliberate


# --- EmailRequiredUserManager ----------------------------------------


@pytest.mark.django_db
def test_create_user_hashes_password() -> None:
    user = User.objects.create_user(username="ada", email="ada@example.com", password="s3cret!")

    assert user.check_password("s3cret!")
    assert user.password != "s3cret!"


@pytest.mark.django_db
def test_create_user_saves_extra_fields() -> None:
    user = User.objects.create_user(
        username="ada", email="ada@example.com", password="s3cret!", first_name="Ada"
    )

    user.refresh_from_db()
    assert user.first_name == "Ada"


@pytest.mark.django_db
def test_create_superuser_makes_staff_superuser() -> None:
    user = User.objects.create_superuser(
        username="admin", email="admin@example.com", password="s3cret!"
    )

    user.refresh_from_db()
    assert (user.is_staff, user.is_superuser) == (True, True)


@pytest.mark.parametrize("email", [None, ""])
def test_create_user_requires_email(email: str | None) -> None:
    with pytest.raises(ValueError, match="^The given email must be set$"):
        User.objects.create_user(username="noemail", email=email, password="x")


def test_create_superuser_requires_email() -> None:
    with pytest.raises(ValueError, match="^The given email must be set$"):
        User.objects.create_superuser(username="admin", email="", password="x")


@pytest.mark.django_db
def test_get_by_email_ignores_case() -> None:
    user = UserFactory.create(email="Ada@Example.com")

    assert User.objects.get_by_email("ADA@example.COM") == user


@pytest.mark.django_db
def test_get_by_email_raises_when_missing() -> None:
    with pytest.raises(User.DoesNotExist):
        User.objects.get_by_email("nobody@example.com")
