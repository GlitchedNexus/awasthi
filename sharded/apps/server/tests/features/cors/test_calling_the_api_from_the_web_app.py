"""Feature: the web app, on its own origin, can call the API from the browser."""

from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APIClient

WEB_APP = "https://app.example.com"


@override_settings(CORS_ALLOWED_ORIGINS=[WEB_APP])
def test_browser_lets_the_web_app_send_a_bearer_token(api_client: APIClient) -> None:
    # Given the web app's origin is allowed (CORS_ALLOWED_ORIGINS)

    # When the browser asks whether the web app may send a token to the API
    response = api_client.options(
        reverse("v1:users:user-me"),
        HTTP_ORIGIN=WEB_APP,
        HTTP_ACCESS_CONTROL_REQUEST_METHOD="GET",
        HTTP_ACCESS_CONTROL_REQUEST_HEADERS="authorization",
    )

    # Then it may, without cookies (the token is the credential)
    assert response.status_code == 200
    assert response.headers["Access-Control-Allow-Origin"] == WEB_APP
    assert "authorization" in response.headers["Access-Control-Allow-Headers"]
    assert "Access-Control-Allow-Credentials" not in response.headers


@override_settings(CORS_ALLOWED_ORIGINS=[WEB_APP])
def test_browser_stops_other_sites_calling_the_api(api_client: APIClient) -> None:
    # Given only the web app's origin is allowed

    # When the browser asks on behalf of another site
    response = api_client.options(
        reverse("v1:users:user-me"),
        HTTP_ORIGIN="https://evil.example.com",
        HTTP_ACCESS_CONTROL_REQUEST_METHOD="GET",
        HTTP_ACCESS_CONTROL_REQUEST_HEADERS="authorization",
    )

    # Then the response doesn't allow it, so the browser blocks the call
    assert "Access-Control-Allow-Origin" not in response.headers
