from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import NotAuthenticated
from rest_framework.filters import SearchFilter
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.serializers import BaseSerializer

from users.models import User
from users.serializers import CurrentUserSerializer, UserSerializer


def signed_in_user(request: Request) -> User:
    """The request's user, typed. The default permissions refuse anonymous requests first."""
    user = request.user
    if not isinstance(user, User):
        raise NotAuthenticated  # pragma: no cover  # IsAuthenticated already refused it
    return user


@extend_schema_view(
    list=extend_schema(
        summary="Active users",
        description="Search by username or name, e.g. to pick a new team member.",
    ),
)
class UserViewSet(mixins.ListModelMixin, viewsets.GenericViewSet[User]):
    """Users: the active ones (to pick from), and the signed-in user (``me``)."""

    queryset = User.objects.filter(is_active=True).order_by("username")
    filter_backends = [SearchFilter]
    search_fields = ["username", "first_name", "last_name"]

    def get_serializer_class(self) -> type[BaseSerializer[User]]:
        match self.action:
            case "me":
                return CurrentUserSerializer
            case _:
                return UserSerializer

    @extend_schema(
        summary="The signed-in user",
        description="Who the token is for, their roles, and the token's scopes.",
        responses=CurrentUserSerializer,
    )
    @action(detail=False)
    def me(self, request: Request) -> Response:
        return Response(self.get_serializer(signed_in_user(request)).data)
