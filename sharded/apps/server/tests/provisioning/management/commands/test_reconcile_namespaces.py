from collections import Counter
from io import StringIO
from unittest.mock import patch

import pytest
from django.core.management import call_command
from django.core.management.base import CommandError

from provisioning.models import NamespaceStatus

MODULE = "provisioning.management.commands.reconcile_namespaces."


@pytest.mark.parametrize("status", [NamespaceStatus.FAILED, NamespaceStatus.CONFLICT])
def test_failure(status: NamespaceStatus) -> None:
    with (
        patch(MODULE + "reconcile_namespaces", return_value=Counter([status])),
        patch(MODULE + "close_old_connections"),
        patch(MODULE + "time.sleep", side_effect=AssertionError),
        pytest.raises(CommandError, match="^Some namespaces could not be reconciled\\.$"),
    ):
        call_command("reconcile_namespaces")


def test_once() -> None:
    output = StringIO()
    with (
        patch(MODULE + "reconcile_namespaces", return_value=Counter([NamespaceStatus.READY])),
        patch(MODULE + "close_old_connections") as close,
        patch(MODULE + "time.sleep", side_effect=AssertionError),
    ):
        call_command("reconcile_namespaces", stdout=output)
    close.assert_called_once_with()
    assert output.getvalue() == "pending=0 ready=1 paused=0 conflict=0 failed=0\n"


def test_watch() -> None:
    with (
        patch(
            MODULE + "reconcile_namespaces",
            side_effect=[Counter([NamespaceStatus.FAILED]), KeyboardInterrupt],
        ) as run,
        patch(MODULE + "close_old_connections") as close,
        patch(MODULE + "time.sleep") as sleep,
        pytest.raises(KeyboardInterrupt),
    ):
        call_command("reconcile_namespaces", "--watch")
    assert run.call_count == close.call_count == 2
    sleep.assert_called_once_with(30)


def test_watch_defaults_to_off() -> None:
    from provisioning.management.commands.reconcile_namespaces import Command

    parser = Command().create_parser("manage.py", "reconcile_namespaces")
    assert parser.parse_args([]).watch is False
    assert parser.parse_args(["--watch"]).watch is True
