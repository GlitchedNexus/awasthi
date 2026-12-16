"""Changes to OAuth clients are recorded, without their secrets (users/models/oauth_history.py)."""

import pytest
from django.apps import apps

from tests.users.factories import OAuthClientFactory

pytestmark = pytest.mark.django_db

OAuthClientEvent = apps.get_model("users", "OAuthClientEvent")


def test_registering_and_changing_a_client_is_recorded() -> None:
    client = OAuthClientFactory.create(name="Web app")
    client.name = "Sharded web"
    client.save()

    assert list(
        OAuthClientEvent.objects.filter(pgh_obj_id=client.pk)
        .order_by("pgh_id")
        .values_list("pgh_label", "name")
    ) == [("insert", "Web app"), ("update", "Sharded web")]


@pytest.mark.parametrize("field", ["client_secret", "updated", "cimd_expires_at"])
def test_secrets_and_bookkeeping_are_not_recorded(field: str) -> None:
    assert field not in {f.name for f in OAuthClientEvent._meta.get_fields()}
