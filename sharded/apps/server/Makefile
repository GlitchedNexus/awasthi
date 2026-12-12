.PHONY: install format lint typecheck test test-parallel check \
	migrations-check dev run migrate makemigrations schema \
	db-up db-down db-logs db-shell db-reset

HOST ?= 127.0.0.1
PORT ?= 8000

# Configuration lives in .env (copy .env.example). Django loads it itself and
# docker compose reads it for compose.yaml, so this file doesn't parse it.
# Environment variables override it, including ones given here:
#   make db-up POSTGRES_PORT=5433

MANAGE := uv run python manage.py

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

# Everything CI runs. Starts the database if it isn't running.
check: lint typecheck migrations-check test

# --- Server ----------------------------------------------------------------

# Development server with auto-reload (config.settings.dev).
dev:
	$(MANAGE) runserver $(HOST):$(PORT)

# Production settings, no reload; needs DJANGO_SECRET_KEY. Not a production
# server: deploy behind gunicorn/uvicorn instead.
run:
	DJANGO_SETTINGS_MODULE=config.settings.prod $(MANAGE) runserver $(HOST):$(PORT) --noreload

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
