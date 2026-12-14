"""Helpers for data migrations.

Migrations that have already run call these too, whenever a database is
built from scratch, so change them only in ways that keep old migrations
working.
"""

from collections.abc import Sequence

from django.apps.registry import Apps
from django.contrib.auth.management import create_permissions
from django.db.models import Q


def ensure_group(apps: Apps, name: str, permissions: Sequence[tuple[str, str]]) -> None:
    """Create the group ``name`` if needed and give it ``permissions``.

    ``permissions`` are ``(app_label, codename)`` pairs. Django normally creates
    permissions after all migrations have run, so on a fresh database they don't
    exist yet: this creates them first. Raises ``LookupError`` for a permission
    that doesn't exist, rather than silently leaving it out.
    """
    for app_config in apps.get_app_configs():
        # create_permissions skips apps whose models_module is empty, which it
        # always is for the historical apps migrations get (if it is set at all).
        original = getattr(app_config, "models_module", None)
        app_config.models_module = True  # type: ignore[assignment]  # only checked for truth
        try:
            # Silent: verbosity 2 and up prints each permission it adds (0 and 1 don't).
            create_permissions(app_config, apps=apps, verbosity=0)  # pragma: no mutate  # see above
        finally:
            app_config.models_module = original

    permission_model = apps.get_model("auth.permission")
    wanted = Q(pk__in=[])  # matches nothing, so an empty list adds nothing
    for app_label, codename in permissions:
        wanted |= Q(content_type__app_label=app_label, codename=codename)
    found = list(permission_model.objects.filter(wanted))
    missing = set(permissions) - {(p.content_type.app_label, p.codename) for p in found}
    if missing:
        raise LookupError(f"Unknown permissions: {sorted(missing)}")

    group, _ = apps.get_model("auth.group").objects.get_or_create(name=name)
    group.permissions.add(*found)


def delete_group(apps: Apps, name: str) -> None:
    """Remove the group ``name``, e.g. when reversing the migration that created it."""
    apps.get_model("auth.group").objects.filter(name=name).delete()
