from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import mixins, viewsets
from rest_framework.serializers import BaseSerializer

from profiles.models import ResourceProfile
from profiles.serializers import (
    ProfileCreateSerializer,
    ProfileUpdateSerializer,
    ResourceProfileSerializer,
)


@extend_schema_view(
    create=extend_schema(
        request=ProfileCreateSerializer, responses={201: ResourceProfileSerializer}
    ),
    partial_update=extend_schema(
        description="Change the quota for all placements using this profile.",
        request=ProfileUpdateSerializer,
        responses=ResourceProfileSerializer,
    ),
)
class ResourceProfileViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet[ResourceProfile],
):
    """Signed-in users can browse profiles. Cluster managers can create and change them."""

    queryset = ResourceProfile.objects.all()
    lookup_field = "code"
    http_method_names = ["get", "post", "patch", "head", "options"]

    def get_serializer_class(self) -> type[BaseSerializer[ResourceProfile]]:
        match self.action:
            case "create":
                return ProfileCreateSerializer
            case "partial_update":
                return ProfileUpdateSerializer
            case _:
                return ResourceProfileSerializer
