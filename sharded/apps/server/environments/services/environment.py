from django.core.exceptions import PermissionDenied
from django.db import transaction
from django.db.models import QuerySet

from core.exceptions import ConflictError
from environments.models import Environment
from registry.models import Application, ApplicationStatus
from users.models import User


def accessible_applications(*, actor: User) -> QuerySet[Application]:
    """Infrastructure details are private to the owning team and operators."""
    applications = Application.objects.visible_to(actor)
    if actor.is_org_admin or actor.has_perm("clusters.manage_clusters"):
        return applications
    return applications.filter(owner_team__memberships__user=actor)


def lock_approved_application(*, application: Application) -> Application:
    """Serialize allocation with registry and approval status changes."""
    current = Application.objects.select_for_update().get(pk=application.pk)
    if current.status != ApplicationStatus.APPROVED:
        raise ConflictError("The application must be approved.")
    return current


@transaction.atomic
def create_environment(*, application: Application, code: str, actor: User) -> Environment:
    if not application.owner_team.can_be_managed_by(actor):
        raise PermissionDenied("Only managers of the owning team can create environments.")
    application = lock_approved_application(application=application)
    # The registry reserves kube-* but allows the bare application code kube.
    if application.code == "kube":
        raise ConflictError("This application would produce a reserved Kubernetes namespace.")
    environment, created = Environment.objects.get_or_create(application=application, code=code)
    if not created:
        raise ConflictError("This application already has that environment.", field="code")
    return environment
