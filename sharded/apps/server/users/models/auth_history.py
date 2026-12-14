"""History for Django's own auth tables: who has which role, and what roles grant.

These tables belong to Django (``auth_group``, ``auth_group_permissions``) or
are created by it (``users_user_groups``, ``users_user_user_permissions``), so
they can't be decorated directly. A proxy model here is another class for the
same table: tracking it installs the triggers on that table, with the
migration in this app.
"""

from django.contrib.auth.models import Group

from core.history import track_history
from users.models.user import User


@track_history()
class UserGroup(User.groups.through):  # type: ignore[misc,name-defined]  # Django's link model
    """A user's membership of a group (a role, such as "Reviewers")."""

    class Meta:
        proxy = True
        default_permissions = ()  # a history handle, not something to grant


@track_history()
class UserPermission(User.user_permissions.through):  # type: ignore[misc,name-defined]  # see above
    """A permission given to one user directly, rather than through a group."""

    class Meta:
        proxy = True
        default_permissions = ()


@track_history()
class AuthGroup(Group):
    """A group: created, renamed or deleted."""

    class Meta:
        proxy = True
        default_permissions = ()


@track_history()
class GroupPermission(Group.permissions.through):  # type: ignore[misc,name-defined]  # see above
    """A permission a group grants to all its members."""

    class Meta:
        proxy = True
        default_permissions = ()
