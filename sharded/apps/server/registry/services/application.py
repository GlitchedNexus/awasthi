"""Registering applications and moving them through their lifecycle.

Team managers (``Team.can_be_managed_by()``) register, edit, submit, withdraw,
decommission and delete their team's applications. Review outcomes (approve,
reject, request changes, suspend, reinstate, reopen a rejected application)
belong to the approvals app, which calls ``change_status()``.

Every write locks the application's row first, so a concurrent edit and status
change can't interleave.
"""

from django.core.exceptions import PermissionDenied
from django.db import transaction
from django.db.models import ProtectedError

from core.exceptions import ConflictError, ServiceError
from registry.models import Application, ApplicationStatus, Criticality
from teams.models import Team, TeamMembership
from users.models import User

NOT_A_MANAGER = "Only those who can manage the owning team can manage its applications."


def create_application(
    *,
    code: str,
    name: str,
    owner_team: Team,
    technical_contact: User,
    criticality: Criticality,
    description: str = "",
    repository_url: str = "",
    actor: User,
) -> Application:
    """Register a draft application for ``owner_team``."""
    _require_manager(team=owner_team, actor=actor)
    _require_active_member(team=owner_team, user=technical_contact)
    with transaction.atomic():
        _require_code_free(code)
        return Application.objects.create(
            code=code,
            name=name,
            description=description,
            owner_team=owner_team,
            technical_contact=technical_contact,
            repository_url=repository_url,
            criticality=criticality,
        )


def update_application(
    *,
    application: Application,
    actor: User,
    code: str | None = None,
    name: str | None = None,
    description: str | None = None,
    repository_url: str | None = None,
    technical_contact: User | None = None,
    criticality: Criticality | None = None,
) -> Application:
    """Change an application's details. ``None`` leaves a field as it is.

    Which fields can change depends on the status (``Application.editable_fields()``).
    """
    given = {
        "code": code,
        "name": name,
        "description": description,
        "repository_url": repository_url,
        "technical_contact": technical_contact,
        "criticality": criticality,
    }
    with transaction.atomic():
        application = _lock(application)
        _require_manager(team=application.owner_team, actor=actor)
        changes = {
            field: value
            for field, value in given.items()
            if value is not None and value != getattr(application, field)
        }
        editable = application.editable_fields()
        for field in sorted(changes):
            if field not in editable:
                raise ConflictError(
                    f"Can't be changed while the application is "
                    f"{application.get_status_display().lower()}.",
                    field=field,
                )
        if code is not None and "code" in changes:
            _require_code_free(code)
        if technical_contact is not None and "technical_contact" in changes:
            _require_active_member(team=application.owner_team, user=technical_contact)
        for field, value in changes.items():
            setattr(application, field, value)
        application.save()
        return application


def submit_application(*, application: Application, actor: User) -> Application:
    """Send a draft, or an application with changes requested, for review."""
    with transaction.atomic():
        application = _lock(application)
        _require_manager(team=application.owner_team, actor=actor)
        # Approving needs someone to contact; ask for one before review, not after.
        _require_active_member(team=application.owner_team, user=application.technical_contact)
        return _move(application, ApplicationStatus.SUBMITTED)


def withdraw_application(*, application: Application, actor: User) -> Application:
    """Take a submitted application back to draft, e.g. to change its code."""
    with transaction.atomic():
        application = _lock(application)
        _require_manager(team=application.owner_team, actor=actor)
        # Draft is also reachable from rejected, but only a reviewer may reopen.
        if application.status != ApplicationStatus.SUBMITTED:
            raise ConflictError(
                f"Only submitted applications can be withdrawn; this one is "
                f"{application.get_status_display().lower()}."
            )
        return _move(application, ApplicationStatus.DRAFT)


def decommission_application(*, application: Application, actor: User) -> Application:
    """Retire an approved or suspended application. Its code stays taken."""
    with transaction.atomic():
        application = _lock(application)
        _require_manager(team=application.owner_team, actor=actor)
        return _move(application, ApplicationStatus.DECOMMISSIONED)


def delete_application(*, application: Application, actor: User) -> None:
    """Delete a draft. Anything submitted is kept (and so is its code)."""
    with transaction.atomic():
        application = _lock(application)
        _require_manager(team=application.owner_team, actor=actor)
        if application.status != ApplicationStatus.DRAFT:
            raise ConflictError("Only draft applications can be deleted.")
        try:
            application.delete()
        except ProtectedError as error:
            # A reopened draft has review history (approvals' decisions).
            raise ConflictError("Applications that have been reviewed can't be deleted.") from error


def change_status(*, application: Application, status: ApplicationStatus) -> Application:
    """Move ``application`` to ``status`` if its lifecycle allows it.

    For the approvals app, which checks who may decide and records the decision
    in the same transaction. Checks only that the change is allowed.
    """
    with transaction.atomic():
        return _move(_lock(application), status)


def _lock(application: Application) -> Application:
    """Lock the row and return a fresh copy, so checks see the saved state."""
    return Application.objects.select_for_update().get(pk=application.pk)


def _move(application: Application, status: ApplicationStatus) -> Application:
    if not application.can_move_to(status):
        raise ConflictError(
            f"Can't move an application from {application.get_status_display().lower()} "
            f"to {status.label.lower()}."
        )
    application.status = status
    application.save()
    return application


def _require_manager(*, team: Team, actor: User) -> None:
    if not team.can_be_managed_by(actor):
        raise PermissionDenied(NOT_A_MANAGER)


def _require_active_member(*, team: Team, user: User) -> None:
    if not TeamMembership.objects.filter(team=team, user=user, user__is_active=True).exists():
        raise ServiceError(
            "The technical contact must be an active member of the owning team.",
            field="technical_contact",
        )


def _require_code_free(code: str) -> None:
    if Application.objects.filter(code=code).exists():
        raise ConflictError("An application with this code already exists.", field="code")
