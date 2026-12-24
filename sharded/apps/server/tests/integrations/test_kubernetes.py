import subprocess
from unittest.mock import patch

import pytest

from integrations.kubernetes import is_ready


@pytest.mark.parametrize(("output", "expected"), [(b"ok\n", True), (b"error", False)])
def test_context(output: bytes, expected: bool) -> None:
    with (
        patch("shutil.which", return_value="/bin/kubectl") as which,
        patch("subprocess.run") as run,
    ):
        run.return_value.stdout = output
        assert is_ready("east") is expected
        which.assert_called_once_with("kubectl")
        run.assert_called_once_with(
            ["/bin/kubectl", "--context=east", "--request-timeout=5s", "get", "--raw=/readyz"],
            stdin=subprocess.DEVNULL,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            timeout=8,
            check=True,
        )


@pytest.mark.parametrize(
    "error",
    [
        OSError(),
        subprocess.TimeoutExpired("kubectl", 8),
        subprocess.CalledProcessError(1, "kubectl"),
    ],
)
def test_failure(error: Exception) -> None:
    with (
        patch("shutil.which", return_value="/bin/kubectl"),
        patch("subprocess.run", side_effect=error),
    ):
        assert is_ready("west") is False


def test_missing_binary() -> None:
    with patch("shutil.which", return_value=None):
        assert is_ready("east") is False
