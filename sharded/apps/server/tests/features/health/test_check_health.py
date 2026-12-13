"""Feature: uptime monitors can check that the service is up."""

from django.urls import reverse
from rest_framework.test import APIClient


def test_monitor_can_check_health_without_logging_in(api_client: APIClient) -> None:
    # Given an uptime monitor with no credentials (api_client)

    # When it checks the health endpoint
    response = api_client.get(reverse("health"))

    # Then the service reports it is up
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
