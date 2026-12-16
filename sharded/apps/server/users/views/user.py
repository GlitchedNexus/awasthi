from drf_spectacular.utils import extend_schema
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from users.models import User
from users.serializers import CurrentUserSerializer


class UserViewSet(viewsets.GenericViewSet[User]):
    """Users. For now, only the signed-in user (``me``)."""

    queryset = User.objects.all()
    serializer_class = CurrentUserSerializer

    @extend_schema(
        summary="The signed-in user",
        description="Who the token is for, their roles, and the token's scopes.",
        responses=CurrentUserSerializer,
    )
    @action(detail=False)
    def me(self, request: Request) -> Response:
        return Response(self.get_serializer(request.user).data)
