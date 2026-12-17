"""Tests for users/serializers/user.py."""

from oauth2_provider.models import AccessToken
from rest_framework.request import Request
from rest_framework.test import APIRequestFactory

from tests.users.factories import UserFactory
from users.serializers import CurrentUserSerializer


def _scopes(auth: object) -> object:
    request = Request(APIRequestFactory().get("/"))
    request.auth = auth
    user = UserFactory.build()
    return CurrentUserSerializer(context={"request": request}).get_scopes(user)


def test_scopes_are_the_tokens_sorted() -> None:
    assert _scopes(AccessToken(scope="registry:write registry:read")) == [
        "registry:read",
        "registry:write",
    ]


def test_scopes_are_null_without_a_token() -> None:
    # A session (the browsable API in development) isn't limited by scopes.
    assert _scopes(None) is None
