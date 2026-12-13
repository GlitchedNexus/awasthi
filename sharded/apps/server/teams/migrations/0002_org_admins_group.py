"""Create the "Org admins" group: people who can manage any team.

Add people to it on their user page in the admin, and tick "Staff status"
there too: no group can grant admin access. Superusers have every permission
already and don't need it.
"""

from django.apps.registry import Apps
from django.db import migrations
from django.db.backends.base.schema import BaseDatabaseSchemaEditor

from core.migration_helpers import delete_group, ensure_group

GROUP = "Org admins"
PERMISSIONS = [
    # Lets them manage any team's members (checked by Team.can_be_managed_by).
    ("teams", "manage_any_team"),
    # Admin only: see and edit teams, manage their members, and the user picker
    # in the members table.
    ("teams", "view_team"),
    ("teams", "change_team"),
    ("teams", "view_teammembership"),
    ("teams", "add_teammembership"),
    ("teams", "change_teammembership"),
    ("teams", "delete_teammembership"),
    ("users", "view_user"),
]


def create_group(apps: Apps, schema_editor: BaseDatabaseSchemaEditor) -> None:
    ensure_group(apps, GROUP, PERMISSIONS)


def remove_group(apps: Apps, schema_editor: BaseDatabaseSchemaEditor) -> None:
    delete_group(apps, GROUP)


class Migration(migrations.Migration):
    dependencies = [
        ("teams", "0001_initial"),
        ("users", "0001_initial"),
        ("auth", "__latest__"),
        ("contenttypes", "__latest__"),
    ]

    operations = [migrations.RunPython(create_group, remove_group)]
