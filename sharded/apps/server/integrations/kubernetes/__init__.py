import shutil
import subprocess


def is_ready(context: str) -> bool:
    """Use the server's trusted kubeconfig. Never return command output to clients."""
    executable = shutil.which("kubectl")
    if executable is None:
        return False
    try:
        result = subprocess.run(  # noqa: S603 - fixed command, explicit context, no shell
            [executable, f"--context={context}", "--request-timeout=5s", "get", "--raw=/readyz"],
            stdin=subprocess.DEVNULL,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            timeout=8,
            check=True,
        )
    except OSError, subprocess.SubprocessError:
        return False
    return result.stdout.strip() == b"ok"
