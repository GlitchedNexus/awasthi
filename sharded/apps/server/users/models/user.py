from typing import Any, ClassVar

from django.contrib.auth.models import AbstractUser, UserManager
from django.db import models
from django.db.models import Q
from django.db.models.functions import Lower

from core.history import track_history


class EmailRequiredUserManager(UserManager["User"]):
    """``UserManager`` that refuses to create a user without an email.

    Django's manager turns a missing email into ``""``; this raises instead, so
    ``create_user``, ``create_superuser`` and their async versions all fail fast.
    """

    def _create_user_object(  # type: ignore[no-untyped-def]  # private Django hook
        self, username: str, email: str | None, password: str | None, **extra_fields: Any
    ):
        if not email:
            raise ValueError("The given email must be set")
        return super()._create_user_object(  # type: ignore[misc]
            username, email, password, **extra_fields
        )

    def get_by_email(self, email: str) -> User:
        """Case-insensitive lookup that uses the ``Lower("email")`` unique index.

        Prefer this to ``email__iexact``: on Postgres that compiles to
        ``UPPER(email)``, which cannot use the index.
        """
        return self.alias(email_lower=Lower("email")).get(email_lower=email.lower())


# Password hashes never go into the history; last_login changes on every login.
@track_history(exclude=["password", "last_login"])
class User(AbstractUser):
    """Project user model.

    Defined up front so fields can be added later without the painful
    mid-project swap away from ``django.contrib.auth.models.User``.
    Always refer to it via ``get_user_model()`` or ``settings.AUTH_USER_MODEL``.
    """

    # Required: NOT NULL (Django default) plus the two constraints below.
    # Stored as typed; uniqueness ignores case.
    email = models.EmailField("email address")

    objects: ClassVar[EmailRequiredUserManager] = EmailRequiredUserManager()

    class Meta(AbstractUser.Meta):
        constraints = [
            # The database is the last line of defence: rejects "" even when a
            # row is written without going through the manager or a form.
            models.CheckConstraint(condition=~Q(email=""), name="users_user_email_not_empty"),
            # "Ada@example.com" and "ada@example.com" are the same mailbox.
            models.UniqueConstraint(
                Lower("email"),
                name="users_user_email_ci_unique",
                violation_error_message="A user with this email address already exists.",
            ),
        ]

    def __str__(self) -> str:
        return self.username

    @property
    def is_reviewer(self) -> bool:
        """Whether the user may decide on applications (the "Reviewers" role)."""
        return self.has_perm("approvals.decide")

    @property
    def is_org_admin(self) -> bool:
        """Whether the user may manage any team (the "Org admins" role)."""
        return self.has_perm("teams.manage_any_team")
