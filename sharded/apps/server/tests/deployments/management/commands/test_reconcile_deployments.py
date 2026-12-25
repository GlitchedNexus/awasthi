from collections import Counter
from io import StringIO
from unittest.mock import patch

import pytest
from django.core.management import call_command
from django.core.management.base import CommandError

from deployments.models import DeploymentStatus

MODULE = "deployments.management.commands.reconcile_deployments."


@pytest.mark.parametrize("status", [DeploymentStatus.FAILED, DeploymentStatus.CONFLICT])
def test_failure(status: DeploymentStatus) -> None:
    with (
        patch(MODULE + "reconcile_deployments", return_value=Counter([status])),
        patch(MODULE + "close_old_connections"),
        patch(MODULE + "time.sleep", side_effect=AssertionError),
        pytest.raises(CommandError, match="^Some deployments were not applied\\.$"),
    ):
        call_command("reconcile_deployments")


def test_once() -> None:
    output = StringIO()
    with (
        patch(MODULE + "reconcile_deployments", return_value=Counter([DeploymentStatus.APPLIED])),
        patch(MODULE + "close_old_connections") as close,
        patch(MODULE + "time.sleep", side_effect=AssertionError),
    ):
        call_command("reconcile_deployments", stdout=output)
    close.assert_called_once_with()
    assert output.getvalue() == "queued=0 blocked=0 conflict=0 failed=0 applied=1\n"


def test_watch() -> None:
    with (
        patch(
            MODULE + "reconcile_deployments",
            side_effect=[Counter([DeploymentStatus.FAILED]), KeyboardInterrupt],
        ) as run,
        patch(MODULE + "close_old_connections") as close,
        patch(MODULE + "time.sleep") as sleep,
        pytest.raises(KeyboardInterrupt),
    ):
        call_command("reconcile_deployments", "--watch")
    assert run.call_count == close.call_count == 2
    sleep.assert_called_once_with(30)


def test_watch_defaults_to_off() -> None:
    from deployments.management.commands.reconcile_deployments import Command

    parser = Command().create_parser("manage.py", "reconcile_deployments")
    assert parser.parse_args([]).watch is False
    assert parser.parse_args(["--watch"]).watch is True
