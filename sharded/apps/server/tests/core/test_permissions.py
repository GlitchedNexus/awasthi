"""Tests for core/permissions.py: which scope a request needs, and who is limited."""

from typing import Any, ClassVar

import pytest
from django.conf import settings
from oauth2_provider.models import AccessToken
from rest_framework.request import Request
from rest_framework.test import APIRequestFactory
from rest_framework.views import APIView

from core.permissions import (
    READ_SCOPE,
    REVIEW_SCOPE,
    WRITE_SCOPE,
    HasTokenScope,
    InsufficientScope,
    required_scope,
)


class _View(APIView):
    pass


class _ReviewView(APIView):
    write_scope: ClassVar[str] = REVIEW_SCOPE


def _request(method: str) -> Request:
    return Request(APIRequestFactory().generic(method, "/api/v1/things/"))


@pytest.mark.parametrize(
    ("method", "view", "scope"),
    [
        ("GET", _View(), READ_SCOPE),
        ("HEAD", _View(), READ_SCOPE),
        ("OPTIONS", _View(), READ_SCOPE),
        ("POST", _View(), WRITE_SCOPE),
        ("PATCH", _View(), WRITE_SCOPE),
        ("DELETE", _View(), WRITE_SCOPE),
        ("GET", _ReviewView(), READ_SCOPE),  # reading decisions is reading
        ("POST", _ReviewView(), REVIEW_SCOPE),
    ],
)
def test_reads_need_read_and_writes_need_the_views_write_scope(
    method: str, view: APIView, scope: str
) -> None:
    assert required_scope(method, view) == scope


def test_a_token_with_the_scope_is_allowed() -> None:
    request = _request("POST")
    request.auth = AccessToken(scope=f"{READ_SCOPE} {WRITE_SCOPE}")  # set by authentication

    assert HasTokenScope().has_permission(request, _View()) is True


def test_a_token_without_the_scope_is_refused_with_a_challenge_naming_it() -> None:
    request = _request("POST")
    request.auth = AccessToken(scope=READ_SCOPE)

    with pytest.raises(InsufficientScope, match="doesn't have the registry:write scope") as error:
        HasTokenScope().has_permission(request, _View())
    assert error.value.auth_header == (
        'Bearer realm="api",error="insufficient_scope",scope="registry:write",'
        'resource_metadata="http://testserver/.well-known/oauth-protected-resource/api"'
    )


def test_a_views_own_write_scope_is_required() -> None:
    request = _request("POST")
    request.auth = AccessToken(scope=f"{READ_SCOPE} {WRITE_SCOPE}")

    with pytest.raises(InsufficientScope, match="doesn't have the registry:review scope"):
        HasTokenScope().has_permission(request, _ReviewView())


def test_requests_without_a_token_are_not_limited_by_scopes() -> None:
    # The browsable API's session (development) and force_authenticate (tests).
    request = _request("POST")
    request.auth = None

    assert HasTokenScope().has_permission(request, _View()) is True


def test_the_scopes_here_are_the_ones_tokens_can_have() -> None:
    oauth: dict[str, Any] = settings.OAUTH2_PROVIDER

    assert (set(oauth["SCOPES"]), oauth["READ_SCOPE"], oauth["WRITE_SCOPE"]) == (
        {READ_SCOPE, WRITE_SCOPE, REVIEW_SCOPE},
        READ_SCOPE,
        WRITE_SCOPE,
    )
