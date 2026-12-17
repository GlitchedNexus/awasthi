"""Tests for core/schema.py: how the OpenAPI schema describes authentication."""

from types import SimpleNamespace
from typing import ClassVar

from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework.views import APIView

from core.permissions import REVIEW_SCOPE
from core.schema import OAuth2Scheme


def test_schema_describes_the_authorization_code_flow_and_scopes(api_client: APIClient) -> None:
    response = api_client.get(reverse("schema"))

    assert response.data["components"]["securitySchemes"] == {
        "oauth2": {
            "type": "oauth2",
            "flows": {
                "authorizationCode": {
                    "authorizationUrl": "/o/authorize/",
                    "tokenUrl": "/o/token/",
                    "refreshUrl": "/o/token/",
                    "scopes": {
                        "registry:read": "See teams and applications, as you can",
                        "registry:write": "Change teams and applications you manage, as you",
                        "registry:review": (
                            "Record review decisions (approve, reject, suspend...) as you"
                        ),
                    },
                }
            },
        }
    }


class _ReviewView(APIView):
    write_scope: ClassVar[str] = REVIEW_SCOPE


def test_an_operation_names_the_scope_its_view_needs() -> None:
    auto_schema = SimpleNamespace(method="POST", view=_ReviewView())

    assert OAuth2Scheme(None).get_security_requirement(auto_schema) == {  # type: ignore[arg-type]  # stand-in
        "oauth2": [REVIEW_SCOPE]
    }
