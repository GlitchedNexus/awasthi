"""How the OpenAPI schema (drf-spectacular) describes our authentication.

Registered by ``CoreConfig.ready()``.
"""

from typing import Any

from django.conf import settings
from drf_spectacular.extensions import OpenApiAuthenticationExtension
from drf_spectacular.openapi import AutoSchema

from core.permissions import required_scope


class OAuth2Scheme(OpenApiAuthenticationExtension):  # type: ignore[no-untyped-call]  # untyped base
    """OAuth 2.1 authorization code (with PKCE); each operation names the scope it needs."""

    target_class = "core.authentication.OAuth2Authentication"
    name = "oauth2"

    def get_security_definition(self, auto_schema: AutoSchema) -> dict[str, Any]:
        return {
            "type": "oauth2",
            "flows": {
                "authorizationCode": {
                    "authorizationUrl": "/o/authorize/",
                    "tokenUrl": "/o/token/",
                    "refreshUrl": "/o/token/",
                    "scopes": settings.OAUTH2_PROVIDER["SCOPES"],
                }
            },
        }

    def get_security_requirement(self, auto_schema: AutoSchema) -> dict[str, list[str]]:
        return {self.name: [required_scope(auto_schema.method, auto_schema.view)]}
