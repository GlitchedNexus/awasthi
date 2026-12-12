# Agent instructions: sharded server

Django + DRF API on PostgreSQL, managed with uv. [`README.md`](README.md) is
the full reference; this file is the rules you must not break. When they
disagree, update both.

## Before you finish any change

Run from `apps/server`:

```sh
make format
make check      # lint + mypy + missing-migration check + tests; must pass
```

`make check` and `make test` start the Postgres container themselves and leave
it running. If you run `uv run pytest` directly, run `make db-up` first.

Configuration comes from `apps/server/.env`, which Django and docker compose
both read; never print or commit its values. If starting the database fails
because the port is taken, set `POSTGRES_PORT` in `.env`. Don't stop other
processes using the port.

## Hard rules

Each rule has a stable ID; refer to rules by it (e.g. "this breaks R4"). New
rules take the next number, and a removed rule's number is never reused.

- **R1 Dependencies:** `uv add` / `uv add --dev` only. Never `pip`, never
  hand-edit versions. Commit `uv.lock` with `pyproject.toml`.
- **R2 One module per resource:** `models/`, `serializers/` and `views/` are
  packages from the start, with one module per resource
  (`<app>/serializers/order.py` holds every `Order*Serializer`). Never one file
  per class. Each package's `__init__.py` re-exports its classes and lists
  them in `__all__`; for models this is required, or Django won't see them.
- **R3 Serializers:** when input differs from output, use one output
  `<Resource>Serializer` plus one input `<Resource><Action>Serializer` per
  write action. Input serializers list fields explicitly (never `"__all__"`)
  and hold write-only validation. Writes respond with the output shape: input
  serializers delegate `to_representation()` to the output serializer.
- **R4 Views:** one view or viewset per resource, never separate read and write
  views. Choose the serializer per action in `get_serializer_class()` and
  declare differing request/response shapes with `@extend_schema`. No business
  logic in views.
- **R5 Migrations:** every model change gets one (`make makemigrations`). Never
  edit or delete a committed migration; add a new one.
- **R6 Users:** never import `django.contrib.auth.models.User`; use
  `settings.AUTH_USER_MODEL` in foreign keys. Create users with
  `User.objects.create_user()`. Look up by email with
  `User.objects.get_by_email()`, not `email__iexact`. Any serializer that
  writes `email` must check case-insensitive uniqueness itself.
- **R7 Database constraints:** data rules that must always hold go in
  database constraints, named `<app>_<model>_<rule>`. `blank=False` and
  validators are not enforced on `save()`.
- **R8 Settings:** shared values in `config/settings/base.py`, overrides in
  `dev.py` / `test.py` / `prod.py`. New environment variables are read with the
  `env*()` helpers and added to `.env.example`. Never commit secrets.
- **R9 API:** endpoints require authentication by default. A public endpoint
  sets `permission_classes = [AllowAny]` deliberately. Endpoints whose shapes
  drf-spectacular can't infer get `@extend_schema`.
- **R10 Types:** strict mypy is the only type checker of record; ignore
  pyright diagnostics and never add `# pyright: ignore`. Annotate everything,
  tests included. Silence checks only per line, with the code and a reason
  (`# type: ignore[misc]  # why`). Don't loosen `pyproject.toml` config to
  make an error go away.
- **R11 Tests:** mirror the source tree: `<app>/<path>/<module>.py` is tested in
  `tests/<app>/<path>/test_<module>.py`, never inside the app. Every test
  directory has an `__init__.py`. Use factories from
  `tests/<app>/factories.py` via `.create()` / `.build()`, and the shared
  fixtures `api_client`, `user`, `auth_client`. Cover failure paths. Keep
  coverage at or above 90%.
- **R12 Imports:** `make lint` enforces numbered import contracts (README
  "Import rules"); refer to them by ID:
  - IMP1 Layered apps: views -> serializers -> models, never upwards.
  - IMP2 Independent core: `core` never imports feature apps.
  - IMP3 No config imports: apps use `django.conf.settings`, never `config`.
  - IMP4 No test imports: production code never imports `tests`.

  Fix violations by moving code, not by editing contracts.
- **R13 New app:** follow the checklist in README "Apps": replace generated
  `models.py` / `views.py` with packages, delete generated `tests.py`, add to
  `INSTALLED_APPS`, URLs under `api/<app>/`, create `tests/<app>/`, and add
  the app to `[tool.importlinter]` in `pyproject.toml` (`root_packages` and
  every list commented `# apps`).

## Ask before

- `make db-reset` or anything else that deletes database data.
- Changing anything under README "Not decided yet" (API authentication,
  versioning, CORS, deployment, login by email).
- Moving or renaming `users.models.user.EmailRequiredUserManager`
  (migrations import it by path).
- Removing a constraint, lowering the coverage threshold, or relaxing ruff,
  mypy or import-linter settings.
