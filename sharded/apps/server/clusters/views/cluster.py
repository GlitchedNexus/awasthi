from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.serializers import BaseSerializer

from clusters.models import Cluster
from clusters.serializers import ClusterCreateSerializer, ClusterSerializer, ClusterUpdateSerializer
from clusters.services import check_cluster, require_manager
from users.views import signed_in_user


@extend_schema_view(
    create=extend_schema(request=ClusterCreateSerializer, responses={201: ClusterSerializer}),
    partial_update=extend_schema(request=ClusterUpdateSerializer, responses=ClusterSerializer),
)
class ClusterViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet[Cluster],
):
    """Registered Kubernetes targets. Requires clusters.manage_clusters."""

    queryset = Cluster.objects.all()
    lookup_field = "code"
    http_method_names = ["get", "post", "patch", "head", "options"]

    def check_permissions(self, request: Request) -> None:
        super().check_permissions(request)
        require_manager(signed_in_user(request))

    def get_serializer_class(self) -> type[BaseSerializer[Cluster]]:
        match self.action:
            case "create":
                return ClusterCreateSerializer
            case "partial_update":
                return ClusterUpdateSerializer
            case _:
                return ClusterSerializer

    @extend_schema(request=None, responses=ClusterSerializer)
    @action(detail=True, methods=["post"])
    def check(self, request: Request, code: str) -> Response:
        """Probe Kubernetes API readiness and return the latest observation."""
        cluster = check_cluster(actor=signed_in_user(request), cluster=self.get_object())
        return Response(ClusterSerializer(cluster).data)
