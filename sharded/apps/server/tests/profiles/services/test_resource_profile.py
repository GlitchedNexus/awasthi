import pytest
from django.core.exceptions import PermissionDenied

from profiles.services import create_profile, update_profile
from tests.profiles.factories import ResourceProfileFactory
from users.models import User


def test_require_manager(user: User) -> None:
    profile = ResourceProfileFactory.create()
    with pytest.raises(PermissionDenied, match="Only cluster managers"):
        create_profile(actor=user, code="test", max_pods=2, cpu_millicores=500, memory_mib=128)
    with pytest.raises(PermissionDenied, match="Only cluster managers"):
        update_profile(actor=user, profile=profile, max_pods=1)


def test_partial_changes_preserve_concurrent_limits(user: User) -> None:
    user.is_superuser = True
    profile = ResourceProfileFactory.create()
    stale = type(profile).objects.get(pk=profile.pk)
    update_profile(actor=user, profile=profile, cpu_millicores=450)
    update_profile(actor=user, profile=stale, max_pods=4)
    profile.refresh_from_db()
    assert (profile.max_pods, profile.cpu_millicores, profile.memory_mib) == (4, 450, 512)
