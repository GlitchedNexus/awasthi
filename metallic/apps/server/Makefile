.PHONY: lint dev run

HOST ?= 127.0.0.1
PORT ?= 8000

lint:
	uv run ruff check .
	uv run ruff format --check .
	uv run pyright
	uv run lint-imports

# Development server with auto-reload.
dev:
	uv run uvicorn metallic_server.main:app --app-dir src --reload --host $(HOST) --port $(PORT)

# Production-style server, no reload.
run:
	uv run uvicorn metallic_server.main:app --app-dir src --host $(HOST) --port $(PORT)
