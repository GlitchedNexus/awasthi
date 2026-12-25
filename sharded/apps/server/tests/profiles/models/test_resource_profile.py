import pytest
from django.db import DatabaseError, IntegrityError, transaction

from profiles.models import ResourceProfile
from tests.profiles.factories import ResourceProfileFactory

pytestmark = pytest.mark.django_db


@pytest.mark.parametrize("field", ["max_pods", "cpu_millicores", "memory_mib"])
def test_limits_are_positive(field: str) -> None:
    with pytest.raises(IntegrityError, match="profiles_positive_limits"), transaction.atomic():
        ResourceProfileFactory.create(**{field: 0})


def test_profile_code() -> None:
    with pytest.raises(IntegrityError, match="profiles_code_format"), transaction.atomic():
        ResourceProfileFactory.create(code="Invalid")
    profile = ResourceProfileFactory.create(code="custom")
    assert str(profile) == "custom"
    with pytest.raises(DatabaseError, match="profiles_code_immutable"), transaction.atomic():
        ResourceProfile.objects.filter(pk=profile.pk).update(code="changed")
