"""Change history, recorded the same way for every tracked model.

Uses django-pghistory: database triggers copy the row into an event table
next to the model (``<Model>Event``, e.g. ``teams.TeamEvent``) on every
insert, every update that changes a field, and every delete, together with a
context (who made the change, and where) from ``pghistory``'s middleware.
Because triggers do it, nothing can skip it: services, the admin, bulk
updates and the shell are all recorded.
"""

from collections.abc import Callable, Sequence
from typing import Any, TypeVar

import pghistory
import pgtrigger
from django.db import models

ModelT = TypeVar("ModelT", bound=type[models.Model])


def append_only_triggers(table: str) -> list[pgtrigger.Trigger]:
    """Triggers that refuse to change or delete rows of ``table``'s history.

    They raise check_violation named ``<table>_no_update`` / ``_no_delete``, so
    Django reports them as IntegrityError like the project's other rules
    (pghistory's own append_only option raises a generic error instead).
    """
    return [
        pgtrigger.Trigger(
            name=f"{table}_{rule}",
            when=pgtrigger.Before,
            operation=operation,
            func=f"""
                RAISE EXCEPTION '{table}_{rule}: history cannot be changed or deleted'
                    USING ERRCODE = 'check_violation';
            """,
        )
        for rule, operation in [("no_update", pgtrigger.Update), ("no_delete", pgtrigger.Delete)]
    ]


def history_trackers() -> list[pghistory.RowEvent]:
    """What is recorded: inserts, updates that change a recorded field, and deletes.

    New objects on each call: pghistory changes trackers while setting them up.
    """
    return [pghistory.InsertEvent(), pghistory.UpdateEvent(), pghistory.DeleteEvent()]


def history_options(model: type[models.Model], exclude: Sequence[str] = ()) -> dict[str, Any]:
    """The ``pghistory.track`` options for ``model``: which fields, and protection.

    ``exclude`` lists fields never copied into the history (e.g. password hashes).
    ``updated_at`` (``TimeStampedModel``) is always left out: it changes on every
    save, so a save that changes nothing else would record an event, and each
    event has its own time (``pgh_created_at``) anyway.
    """
    event_table = f"{model._meta.app_label}_{model._meta.model_name}event"
    fields = {field.name for field in model._meta.concrete_fields}
    return {
        "exclude": [*exclude, *(["updated_at"] if "updated_at" in fields else [])],
        "append_only": False,  # replaced by our own named triggers
        "meta": {"triggers": append_only_triggers(event_table)},
    }


def track_history(*, exclude: Sequence[str] = ()) -> Callable[[ModelT], ModelT]:
    """Class decorator: record every change to the model in an append-only history.

    See ``history_trackers`` and ``history_options`` for what is recorded.
    """

    def decorator(model: ModelT) -> ModelT:
        # Runs when models are defined, before any test, so mutmut can't link it
        # to one. The decisions are in history_trackers / history_options, tested.
        pghistory.track(*history_trackers(), **history_options(model, exclude))(
            model
        )  # pragma: no mutate  # see above
        return model

    return decorator
