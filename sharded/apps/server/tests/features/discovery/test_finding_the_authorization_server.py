"""Feature: a client that knows only the API's address can find out how to get a token.

This is how MCP clients and other OAuth clients discover us (RFC 9728, RFC 8414).
"""

from django.urls import reverse
from rest_framework.test import APIClient


def test_api_names_its_authorization_server_and_scopes(api_client: APIClient) -> None:
    # Given a client that was pointed at the API's metadata by a 401 (api_client)

    # When it reads the metadata
    response = api_client.get(
        reverse("oauth2_provider:oauth-resource-metadata-path", kwargs={"resource_path": "api"})
    )

    # Then it learns the resource to ask a token for, who issues tokens, and the scopes
    assert response.status_code == 200
    assert response.json() == {
        "resource": "http://testserver/api",
        "resource_name": "Sharded API",
        "authorization_servers": ["http://testserver"],
        "scopes_supported": ["registry:read", "registry:review", "registry:write"],
        "bearer_methods_supported": ["header"],
    }


def test_agents_learn_they_can_register_themselves(api_client: APIClient) -> None:
    # Given an MCP client that found the authorization server (api_client)

    # When it reads the server's metadata
    metadata = api_client.get(reverse("oauth2_provider:oauth-server-metadata")).json()

    # Then it learns it may use an https URL describing itself as its client_id
    assert metadata["client_id_metadata_document_supported"] is True
    assert "registration_endpoint" not in metadata  # no dynamic registration


def test_authorization_server_describes_how_to_get_a_token(api_client: APIClient) -> None:
    # Given a client that found the authorization server (api_client)

    # When it reads the server's metadata
    response = api_client.get(reverse("oauth2_provider:oauth-server-metadata"))

    # Then it learns where to send the user and where to get tokens, and that
    # only authorization code with S256 PKCE (and refreshing) is accepted
    metadata = response.json()
    assert response.status_code == 200
    assert {
        key: metadata[key]
        for key in [
            "issuer",
            "authorization_endpoint",
            "token_endpoint",
            "code_challenge_methods_supported",
            "response_types_supported",
        ]
    } == {
        "issuer": "http://testserver",
        "authorization_endpoint": "http://testserver/o/authorize/",
        "token_endpoint": "http://testserver/o/token/",
        "code_challenge_methods_supported": ["S256"],
        "response_types_supported": ["code"],
    }
