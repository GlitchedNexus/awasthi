import time
from typing import Any

from django.core.management.base import BaseCommand, CommandError, CommandParser
from django.db import close_old_connections

from deployments.models import DeploymentStatus
from deployments.services import reconcile_deployments


class Command(BaseCommand):
    help = "Apply requested deployment revisions once or continuously with --watch."

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument("--watch", action="store_true")

    def handle(self, *args: Any, **options: Any) -> None:
        while True:
            close_old_connections()
            counts = reconcile_deployments()
            self.stdout.write(" ".join(f"{status}={counts[status]}" for status in DeploymentStatus))
            if not options["watch"]:
                if counts.total() != counts[DeploymentStatus.APPLIED]:
                    raise CommandError("Some deployments were not applied.")
                return
            time.sleep(30)
