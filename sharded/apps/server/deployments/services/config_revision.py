from django.core.exceptions import PermissionDenied
from django.db import transaction
from pydantic import ValidationError

from core.exceptions import ConflictError, ServiceError
from deployments.models import ConfigRevision
from deployments.schemas import ApplicationConfig
from environments.services.environment import lock_approved_application
from registry.models import Application
from users.models import User


@transaction.atomic
def create_revision(
    *, application: Application, actor: User, config: object, base_revision: int | None = None
) -> ConfigRevision:
    """Serialize numbering with approval changes. A base revision guards against stale edits."""
    application = lock_approved_application(application=application)
    if not application.owner_team.can_be_managed_by(actor):
        raise PermissionDenied("Only managers of the owning team can publish configuration.")
    try:
        snapshot = ApplicationConfig.model_validate(config)
    except ValidationError as exc:
        # Expose the location and rule, never the submitted value.
        error = exc.errors()[0]
        location = ".".join(map(str, error["loc"])) or "config"
        raise ServiceError(f"{location}: {error['msg']}", field="config") from exc
    number = (
        ConfigRevision.objects.filter(application=application)
        .values_list("number", flat=True)
        .first()
        or 0
    )
    if base_revision is not None and number != base_revision:
        raise ConflictError(
            "The configuration has changed. Refresh before saving.", field="base_revision"
        )
    return ConfigRevision.objects.create(
        application=application, created_by=actor, number=number + 1, config=snapshot.model_dump()
    )
