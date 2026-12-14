"""Create the "Reviewers" group: people who decide on applications.

Add people to it on their user page in the admin, and tick "Staff status"
there too: no group can grant admin access. Superusers have every permission
already and don't need it.
"""

from django.apps.registry import Apps
from django.db import migrations
from django.db.backends.base.schema import BaseDatabaseSchemaEditor

from core.migration_helpers import delete_group, ensure_group

GROUP = "Reviewers"
PERMISSIONS = [
    # Lets them decide (checked by approvals.services.decide).
    ("approvals", "decide"),
    # Admin only: the "add decision" form, the list of decisions, and the
    # application picker in that form.
    ("approvals", "add_approvaldecision"),
    ("approvals", "view_approvaldecision"),
    ("registry", "view_application"),
]


def create_group(apps: Apps, schema_editor: BaseDatabaseSchemaEditor) -> None:
    ensure_group(apps, GROUP, PERMISSIONS)


def remove_group(apps: Apps, schema_editor: BaseDatabaseSchemaEditor) -> None:
    delete_group(apps, GROUP)


class Migration(migrations.Migration):
    dependencies = [
        ("approvals", "0001_initial"),
        ("registry", "0001_initial"),
        ("auth", "__latest__"),
        ("contenttypes", "__latest__"),
    ]

    operations = [migrations.RunPython(create_group, remove_group)]
