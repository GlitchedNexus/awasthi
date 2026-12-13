import pytest
from django.contrib.auth.models import Group

from tests.users.factories import UserFactory
from users.models import User


@pytest.fixture
def reviewer(db: None) -> User:
    """A user in the "Reviewers" group (created by a data migration)."""
    user = UserFactory.create(username="rev")
    user.groups.add(Group.objects.get(name="Reviewers"))
    return user
