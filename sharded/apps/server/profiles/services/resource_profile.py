from clusters.services import require_manager
from core.exceptions import ConflictError
from profiles.models import ResourceProfile
from users.models import User


def create_profile(
    *, actor: User, code: str, max_pods: int, cpu_millicores: int, memory_mib: int
) -> ResourceProfile:
    require_manager(actor)
    profile, created = ResourceProfile.objects.get_or_create(
        code=code,
        defaults={
            "max_pods": max_pods,
            "cpu_millicores": cpu_millicores,
            "memory_mib": memory_mib,
        },
    )
    if not created:
        raise ConflictError("A profile with this code already exists.", field="code")
    return profile


def update_profile(
    *,
    actor: User,
    profile: ResourceProfile,
    max_pods: int | None = None,
    cpu_millicores: int | None = None,
    memory_mib: int | None = None,
) -> ResourceProfile:
    """Change limits for every placement referencing this profile."""
    require_manager(actor)
    fields = ["updated_at"]
    if max_pods is not None:
        profile.max_pods = max_pods
        fields.append("max_pods")
    if cpu_millicores is not None:
        profile.cpu_millicores = cpu_millicores
        fields.append("cpu_millicores")
    if memory_mib is not None:
        profile.memory_mib = memory_mib
        fields.append("memory_mib")
    profile.save(update_fields=fields)
    return profile
