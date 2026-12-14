from typing import Any

from django import forms
from django.contrib import admin
from django.core.exceptions import PermissionDenied, ValidationError
from django.http import HttpRequest

from approvals.models import ApprovalDecision
from approvals.services import decide
from core.exceptions import ServiceError
from users.models import User


class DecisionForm(forms.ModelForm[ApprovalDecision]):
    """The admin's "add decision" form: it records the decision through ``decide()``.

    The decision is made while the form is validated, so every refusal shows
    as a form error. ``ApprovalDecisionAdmin.save_model`` then has nothing left
    to save. The admin runs the whole request in a transaction.
    """

    decided_by: User  # set per request by ApprovalDecisionAdmin.get_form

    class Meta:
        model = ApprovalDecision
        fields = ["application", "outcome", "comment"]

    def clean(self) -> dict[str, Any]:
        super().clean()
        cleaned = self.cleaned_data
        if self.errors:
            return cleaned
        try:
            self.instance = decide(
                application=cleaned["application"],
                outcome=cleaned["outcome"],
                comment=cleaned["comment"],
                decided_by=self.decided_by,
            )
        except PermissionDenied as error:
            raise ValidationError(str(error)) from error
        except ServiceError as error:
            if error.field is None:
                raise ValidationError(error.message) from error
            self.add_error(error.field, error.message)
        return cleaned


@admin.register(ApprovalDecision)
class ApprovalDecisionAdmin(admin.ModelAdmin[ApprovalDecision]):
    """Review decisions: added through ``decide()``, never changed or deleted."""

    form = DecisionForm
    list_display = ["created_at", "application", "outcome", "decided_by"]
    list_filter = ["outcome"]
    search_fields = ["application__code"]
    autocomplete_fields = ["application"]

    def get_form(
        self,
        request: HttpRequest,
        obj: ApprovalDecision | None = None,
        change: bool = False,
        **kwargs: Any,
    ) -> type[forms.ModelForm[ApprovalDecision]]:
        # Django's arguments, passed on unchanged (decisions open read-only anyway).
        form = super().get_form(
            request, obj, change=change, **kwargs
        )  # pragma: no mutate  # see above
        # A fresh class per request, so the reviewer can be stored on it.
        form.decided_by = request.user  # type: ignore[attr-defined]  # DecisionForm declares it
        return form

    def save_model(
        self,
        request: HttpRequest,
        obj: ApprovalDecision,
        form: forms.ModelForm[ApprovalDecision],
        change: bool,
    ) -> None:
        # decide() already saved it while the form was validated.
        return None

    def has_change_permission(
        self, request: HttpRequest, obj: ApprovalDecision | None = None
    ) -> bool:
        return False

    def has_delete_permission(
        self, request: HttpRequest, obj: ApprovalDecision | None = None
    ) -> bool:
        return False
