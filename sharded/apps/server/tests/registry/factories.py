from typing import Any

import factory

from registry.models import Application, ApplicationStatus, Criticality
from teams.models import TeamMembership
from tests.teams.factories import TeamFactory
from tests.users.factories import UserFactory


class ApplicationFactory(factory.django.DjangoModelFactory[Application]):
    """A draft application whose technical contact is a member of its team.

    Pass ``contact_is_member=False`` to skip creating that membership.
    """

    class Meta:
        model = Application
        skip_postgeneration_save = True

    code = factory.Sequence(lambda n: f"app-{n}")
    name = factory.Sequence(lambda n: f"Application {n}")
    owner_team = factory.SubFactory(TeamFactory)
    technical_contact = factory.SubFactory(UserFactory)
    criticality = Criticality.MEDIUM
    status = ApplicationStatus.DRAFT

    @factory.post_generation  # type: ignore[untyped-decorator]  # factory-boy has no hints for it
    def contact_is_member(obj: Application, create: bool, extracted: Any, **kwargs: Any) -> None:
        if create and extracted is not False:
            TeamMembership.objects.get_or_create(team=obj.owner_team, user=obj.technical_contact)
