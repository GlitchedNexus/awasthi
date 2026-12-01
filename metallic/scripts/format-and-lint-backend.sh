#!/bin/sh
set -eu

# Run from the backend root, even when invoked from the monorepo root.
cd "$(dirname "$0")/../apps/api"

# Format even if Ruff finds lint errors that need a manual fix.
lint_status=0
uv run ruff check --fix . || lint_status=$?

uv run ruff format .
exit "$lint_status"
