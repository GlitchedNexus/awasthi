import time
from typing import Any

from django.core.management.base import BaseCommand, CommandError, CommandParser
from django.db import close_old_connections

from provisioning.models import NamespaceStatus
from provisioning.services import reconcile_namespaces


class Command(BaseCommand):
    help = "Reconcile reserved namespaces once, or continuously with --watch."

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument("--watch", action="store_true")

    def handle(self, *args: Any, **options: Any) -> None:
        while True:
            close_old_connections()
            counts = reconcile_namespaces()
            self.stdout.write(" ".join(f"{status}={counts[status]}" for status in NamespaceStatus))
            if not options["watch"]:
                if counts[NamespaceStatus.FAILED] or counts[NamespaceStatus.CONFLICT]:
                    raise CommandError("Some namespaces could not be reconciled.")
                return
            time.sleep(30)
