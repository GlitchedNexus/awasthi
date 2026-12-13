from django.contrib import admin
from django.contrib.admin import ActionLocation
from django.contrib.admin.options import Action
from django.db.models import QuerySet
from django.http import HttpRequest

from registry.models import Application, ApplicationStatus


class NeedsContactFilter(admin.SimpleListFilter):
    """Open applications whose technical contact is inactive or has left the team."""

    title = "technical contact"
    parameter_name = "contact"

    def lookups(
        self, request: HttpRequest, model_admin: admin.ModelAdmin[Application]
    ) -> list[tuple[str, str]]:
        return [("needed", "Needs a new contact")]

    def queryset(
        self, request: HttpRequest, queryset: QuerySet[Application]
    ) -> QuerySet[Application]:
        if self.value() == "needed":
            return queryset & Application.objects.needing_contact()
        return queryset


@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin[Application]):
    """Applications.

    The status is read-only: it changes only through the lifecycle services,
    so review decisions can't be skipped. Other edits here bypass
    ``registry.services`` and are for repairing data; the database triggers
    (code fixed after draft, only drafts deletable) still apply.
    """

    list_display = ["code", "name", "owner_team", "status", "criticality"]
    list_filter = ["status", "criticality", NeedsContactFilter]
    search_fields = ["code", "name"]
    autocomplete_fields = ["owner_team", "technical_contact"]

    def get_readonly_fields(
        self, request: HttpRequest, obj: Application | None = None
    ) -> tuple[str, ...]:
        if obj is not None and obj.status != ApplicationStatus.DRAFT:
            return ("status", "code")
        return ("status",)

    def has_delete_permission(self, request: HttpRequest, obj: Application | None = None) -> bool:
        # Only drafts can be deleted (the database refuses the rest anyway).
        if obj is not None and obj.status != ApplicationStatus.DRAFT:
            return False
        return super().has_delete_permission(request)

    def get_actions(
        self, request: HttpRequest, action_location: ActionLocation = ActionLocation.CHANGE_LIST
    ) -> dict[str, Action]:
        # "Delete selected" checks permission without the objects, so it would
        # try to delete submitted applications too. Delete drafts one at a time.
        # Django's own actions don't depend on the location; pass it on anyway.
        actions = super().get_actions(request, action_location)  # pragma: no mutate  # see above
        actions.pop("delete_selected", None)
        return actions
