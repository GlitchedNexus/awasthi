"""Feature: anyone signed in can find active users, e.g. to add them to a team."""

import pytest
from django.urls import reverse
from rest_framework.test import APIClient

from tests.users.factories import UserFactory

pytestmark = pytest.mark.django_db


def test_people_are_found_by_name_or_username(auth_client: APIClient) -> None:
    # Given colleagues, one of them deactivated
    grace = UserFactory.create(username="ghopper", first_name="Grace", last_name="Hopper")
    UserFactory.create(username="gracie", first_name="Gracie", is_active=False)
    UserFactory.create(username="ada", first_name="Ada")

    # When I search for "grace"
    response = auth_client.get(reverse("v1:users:user-list"), {"search": "grace"})

    # Then I find the active match only, without their email address
    assert response.status_code == 200
    assert response.json()["results"] == [
        {
            "id": grace.pk,
            "username": "ghopper",
            "first_name": "Grace",
            "last_name": "Hopper",
            "is_active": True,
        }
    ]
