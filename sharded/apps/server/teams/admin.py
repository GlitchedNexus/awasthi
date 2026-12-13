from django.contrib import admin
from django.db.models import QuerySet
from django.http import HttpRequest

from teams.models import Team, TeamMembership


class TeamMembershipInline(admin.TabularInline[TeamMembership, Team]):
    model = TeamMembership
    extra = 0
    autocomplete_fields = ["user"]


class ActiveMaintainerFilter(admin.SimpleListFilter):
    """Find teams nobody can manage, e.g. after their maintainers were deactivated."""

    title = "active maintainer"
    parameter_name = "active_maintainer"

    def lookups(
        self, request: HttpRequest, model_admin: admin.ModelAdmin[Team]
    ) -> list[tuple[str, str]]:
        return [("none", "None: needs a maintainer")]

    def queryset(self, request: HttpRequest, queryset: QuerySet[Team]) -> QuerySet[Team]:
        if self.value() == "none":
            return queryset & Team.objects.without_active_maintainer()
        return queryset


@admin.register(Team)
class TeamAdmin(admin.ModelAdmin[Team]):
    """Teams and their members.

    Edits here bypass ``teams.services``: the admin can leave a team without a
    maintainer. That's deliberate, so staff can repair data.
    """

    list_display = ["slug", "name", "created_at"]
    search_fields = ["slug", "name"]
    list_filter = [ActiveMaintainerFilter]
    inlines = [TeamMembershipInline]
