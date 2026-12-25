.PHONY: provision provision-watch install format lint typecheck test test-parallel check \
	coverage-diff mutate migrations-check dev run migrate makemigrations schema \
	db-up db-down db-logs db-shell db-reset

HOST ?= 127.0.0.1
PORT ?= 8000

# Configuration lives in .env (copy .env.example). Django loads it itself and
# docker compose reads it for compose.yaml, so this file doesn't parse it.
# Environment variables override it, including ones given here:
#   make db-up POSTGRES_PORT=5433

MANAGE := uv run python manage.py

# Branch that coverage-diff compares against.
DIFF_BASE ?= origin/main

# --- Setup -----------------------------------------------------------------

install:
	uv sync

# --- Quality ---------------------------------------------------------------

# Apply formatting and auto-fixable lint fixes.
format:
	uv run ruff format .
	uv run ruff check --fix .

# Check only; fails on any issue (use in CI).
lint:
	uv run ruff check .
	uv run ruff format --check .
	uv run lint-imports

typecheck:
	uv run mypy

# Tests run against Postgres; db-up starts it if needed (no-op when running).
test: db-up
	uv run pytest

test-parallel: db-up
	uv run pytest -n auto

# Fails if a model change has no migration. Uses the database to check that
# applied migrations are consistent, so it starts it too.
migrations-check: db-up
	$(MANAGE) makemigrations --check --dry-run

# Every line changed since DIFF_BASE must be run by a test. Reads the
# coverage.xml written by the last test run, so run `make test` first.
coverage-diff:
	uv run diff-cover coverage.xml --compare-branch=$(DIFF_BASE) --fail-under=100

# Mutation testing: change the app code in small ways and check that a test
# fails for every change. Reruns only what changed since the last run.
# Mutmut overlays tests onto its cached copy, leaving renamed or deleted
# tests behind. Refresh only that copy and keep the mutation results.
mutate: db-up
	test ! -L mutants
	rm -rf -- mutants/tests
	uv run mutmut run
	uv run mutmut export-cicd-stats
	uv run python -c 'import json, sys; s = json.load(open("mutants/mutmut-cicd-stats.json")); \
		missed = s["total"] - s["skipped"] - s["killed"] - s["timeout"]; \
		sys.exit(f"{missed} mutant(s) not caught by any test; see: uv run mutmut results" if missed else 0)'

# Everything CI runs. Starts the database if it isn't running.
check: lint typecheck migrations-check test coverage-diff mutate

# --- Server ----------------------------------------------------------------

# Development server with auto-reload (config.settings.dev): the API, the
# admin and the MCP endpoint (/mcp), which needs an ASGI server.
dev:
	DJANGO_SETTINGS_MODULE=config.settings.dev uv run uvicorn config.asgi:application \
		--reload --host $(HOST) --port $(PORT)

# Production settings, no reload; needs DJANGO_SECRET_KEY. Not a production
# server: deploy behind gunicorn/uvicorn instead.
run:
	DJANGO_SETTINGS_MODULE=config.settings.prod $(MANAGE) runserver $(HOST):$(PORT) --noreload

provision:
	$(MANAGE) reconcile_namespaces

provision-watch:
	$(MANAGE) reconcile_namespaces --watch

migrate:
	$(MANAGE) migrate

makemigrations:
	$(MANAGE) makemigrations

# Write the OpenAPI schema to a file (for client generation / review).
schema:
	$(MANAGE) spectacular --file openapi.yaml --validate

# --- Database (Docker) -----------------------------------------------------

# Start Postgres on 127.0.0.1:$POSTGRES_PORT and wait until it is healthy.
db-up:
	docker compose up -d --wait db

db-down:
	docker compose down

db-logs:
	docker compose logs -f db

# Uses the container's own credentials.
db-shell:
	docker compose exec db sh -c 'psql -U "$$POSTGRES_USER" -d "$$POSTGRES_DB"'

# Delete the container AND its data volume, then start fresh.
db-reset:
	docker compose down -v
	docker compose up -d --wait db
