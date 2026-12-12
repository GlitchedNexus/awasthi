#!/bin/sh
set -eu

cd "$(dirname "$0")/../apps/server"

# Format even if Ruff finds lint errors that need a manual fix.
lint_status=0
uv run ruff check --fix . || lint_status=$?

uv run ruff format .
exit "$lint_status"
