from django.db.models import QuerySet, Value
from django.db.models.functions import Coalesce
from rest_framework import mixins, viewsets

from environments.models import Placement
from environments.services import accessible_applications
from provisioning.models import NamespaceStatus
from provisioning.serializers import NamespaceSerializer
from users.views import signed_in_user


class NamespaceViewSet(mixins.ListModelMixin, viewsets.GenericViewSet[Placement]):
    """Latest namespace observations for placements visible to the caller."""

    queryset = Placement.objects.all()
    serializer_class = NamespaceSerializer

    def get_queryset(self) -> QuerySet[Placement]:
        applications = accessible_applications(actor=signed_in_user(self.request))
        return (
            Placement.objects.filter(environment__application__in=applications)
            .select_related("environment__application", "cluster", "provisioning")
            .annotate(status=Coalesce("provisioning__status", Value(NamespaceStatus.PENDING)))
            .order_by("pk")
        )
