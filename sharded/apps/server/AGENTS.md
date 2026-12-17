# Agent instructions: sharded server

Django + DRF API on PostgreSQL, managed with uv. [`README.md`](README.md) is
the full reference; this file is the rules you must not break. When they
disagree, update both.

## Before you finish any change

Run from `apps/server`:

```sh
make format
make check      # lint, mypy, migrations, tests, diff coverage, mutation testing; must pass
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
  per class. `services/` follows the same layout, created when the app first
  has business logic. Each package's `__init__.py` re-exports its public names
  and lists them in `__all__`; for models this is required, or Django won't
  see them.
- **R3 Serializers:** when input differs from output, use one output
  `<Resource>Serializer` plus one input `<Resource><Action>Serializer` per
  write action. Input serializers list fields explicitly (never `"__all__"`)
  and hold write-only validation. Writes respond with the output shape: input
  serializers delegate `to_representation()` to the output serializer.
- **R4 Views:** one view or viewset per resource, never separate read and write
  views. Choose the serializer per action in `get_serializer_class()` and
  declare differing request/response shapes with `@extend_schema`. No business
  logic in views: it goes in services (R15).
- **R5 Migrations:** every model change gets one (`make makemigrations`). Never
  edit or delete a committed migration; add a new one.
- **R6 Users:** never import `django.contrib.auth.models.User`; use
  `settings.AUTH_USER_MODEL` in foreign keys. Create users with
  `User.objects.create_user()`. Look up by email with
  `User.objects.get_by_email()`, not `email__iexact`. Any serializer that
  writes `email` must check case-insensitive uniqueness itself. Don't delete
  users: deactivate them (`is_active = False`). Never block deactivation:
  apps handle inactive users themselves (README "Users").
- **R7 Database constraints:** data rules that must always hold go in
  database constraints, named `<app>_<model>_<rule>`; rules that compare a
  row before and after a change go in `Meta.triggers` (django-pgtrigger, README
  "Models"), named the same way. `blank=False` and validators are not
  enforced on `save()`.
- **R8 Settings:** shared values in `config/settings/base.py`, overrides in
  `dev.py` / `test.py` / `prod.py`. New environment variables are read with the
  `env*()` helpers and added to `.env.example`. Never commit secrets.
- **R9 API:** endpoints live under `/api/v1/<app>/` and require a bearer token
  with the request's scope by default. A public endpoint sets
  `permission_classes = [AllowAny]` deliberately; any other view that sets
  `permission_classes` keeps the defaults
  (`[*api_settings.DEFAULT_PERMISSION_CLASSES, ...]`). Endpoints whose shapes
  drf-spectacular can't infer get `@extend_schema`.
- **R10 Types:** strict mypy is the only type checker of record; ignore
  pyright diagnostics and never add `# pyright: ignore`. Annotate everything,
  tests included. Silence checks only per line, with the code and a reason
  (`# type: ignore[misc]  # why`). Don't loosen `pyproject.toml` config to
  make an error go away.
- **R11 Tests:** all tests live under `tests/`, never inside an app, in two
  kinds (README "Tests"):
  - _Unit tests_ check one module and mirror the source tree:
    `<app>/<path>/<module>.py` is tested in
    `tests/<app>/<path>/test_<module>.py`.
  - _Feature tests_ check what a client can do, through the HTTP API only.
    They live in `tests/features/<feature>/test_<behaviour>.py`, are named
    after the behaviour, and are laid out as `# Given` / `# When` / `# Then`.
    They set up state with factories and never call views, serializers,
    services or model methods directly. Every endpoint gets feature tests for
    its main success and failure scenarios. Unit tests are for logic (validation,
    permissions, querysets): don't repeat a feature test as a unit test.
    `features` is reserved: no app may use that name.

  Every test directory has an `__init__.py`. Use factories from
  `tests/<app>/factories.py` via `.create()` / `.build()`, and the shared
  fixtures `api_client`, `user`, `auth_client`, `token_client`. Cover failure
  paths. Keep coverage at or above 90%.

- **R12 Imports:** `make lint` enforces numbered import contracts (README
  "Import rules"); refer to them by ID:
  - IMP1 Layered apps: views -> serializers -> services -> models, never
    upwards.
  - IMP2 Independent core: `core` never imports feature apps.
  - IMP3 No config imports: apps use `django.conf.settings`, never `config`.
  - IMP4 No test imports: production code never imports `tests`.
  - IMP5 Framework-free services: `<app>.services` and `core.exceptions`
    never import `rest_framework`.

  Fix violations by moving code, not by editing contracts.

- **R13 New app:** follow the checklist in README "Apps": replace generated
  `models.py` / `views.py` with packages, delete generated `tests.py`, add to
  `INSTALLED_APPS`, URLs under `api/v1/<app>/`, create `tests/<app>/`, and add
  the app to `[tool.importlinter]` in `pyproject.toml` (`root_packages` and
  every list commented `# apps`), and to `source_paths` in `[tool.mutmut]`.
  Decide which models get history (R16).
- **R14 Test quality:** a test must be able to fail when the code is wrong
  (README "Test quality"). Enforced by `make check`:
  - Every changed line is run by a test (`make coverage-diff`, 100% against
    `origin/main`).
  - Every mutant survives no test run (`make mutate`): if mutmut changes the
    code and every test still passes, add or fix a test.
  - Tests pass in any order (pytest-randomly) and in parallel.
  - Test functions contain no `if` / `for` / `while` / `try` / `match` (use
    `parametrize`), and each checks something (`assert`, `pytest.raises`,
    `pytest.warns`) (`tests/test_test_quality.py`).

  Checked in review:
  - Don't test Django, DRF or factory-boy themselves (that a field has a
    `max_length`, that an undefined method gets 405); test our decisions.
  - Assert the outcome, exactly: the response body as well as the status,
    the actual value rather than `is not None`, errors by type and message
    (`match=`), validation errors by field.
  - Test a database constraint by writing the bad row straight to the
    database (bypassing `full_clean()` and serializers) and matching the
    constraint name in the `IntegrityError`.
  - Every endpoint has tests for each failure case that applies: not logged
    in, not allowed, invalid input, not found.

  Exempt a line only with a reason: `# pragma: no cover  # why`,
  `# pragma: no mutate  # why`.

- **R15 Services:** business logic goes in `<app>/services/<resource>.py`
  (README "Services"): rules spanning several models or apps, multi-step
  writes, side effects (email, external calls). Services are typed functions
  with keyword-only arguments that take and return models and plain values,
  never `Request`s or serializers; wrap multi-write services in
  `transaction.atomic()`. To refuse an operation, raise a `core.exceptions`
  error (`ServiceError` 400, `NotFoundError` 404, `ConflictError` 409, with
  `field=` for a field error) or Django's `PermissionDenied` (403), never a
  DRF exception (IMP5). Serializer `create()` / `update()` and viewset
  actions call services; logic about a single model stays on its model or
  manager. Unit-test services in `tests/<app>/services/test_<resource>.py`.
- **R16 History:** models holding business data are decorated with
  `@track_history()` (`core/history.py`, README "History"). Never record
  secrets: list password hashes, tokens and keys in `exclude=`. Track tables
  we don't own (Django's, libraries', automatic many-to-many links) through a
  proxy model in our app. Don't disable, edit or delete history; event tables
  are append-only.
- **R17 API authentication:** OAuth 2.1 bearer tokens from this server
  (django-oauth-toolkit; README "API authentication"). Never accept tokens in
  URLs, cookies for the API outside `dev.py`, or tokens issued for another
  resource. Scopes (`core.permissions`) limit what a token may do; they never
  replace the services' permission checks. A view whose writes need more than
  `registry:write` sets `write_scope`. Don't weaken the `OAUTH2_PROVIDER`
  security settings (PKCE, rotation, `COMPLIANT_BCP_RFC9700_*`) or track
  token and grant tables in history. Plain http redirect URIs are allowed
  only to loopback hosts (`core.oauth2_validator`); don't widen that. Test
  scopes and authentication with `token_client`.
- **R18 MCP tools:** tools in `agents/tools/<resource>.py` call services,
  visibility querysets and serializers, like views (R4, R15): no business
  rules of their own. List each in its module's `TOOLS` with the scope it
  needs and honest hints (`read_only`, `destructive`). Irreversible actions
  (deleting, decommissioning) aren't tools. `/mcp` accepts only tokens issued
  for it (`agents.gate`). Test tools over HTTP with `tests/agents/client.py`
  (README "MCP").

## Ask before

- `make db-reset` or anything else that deletes database data.
- Changing anything under README "Not decided yet" (deployment, single sign-on,
  machine clients, login by email), or the decisions in README "API
  authentication", "MCP", "CORS" and API versioning.
- Moving or renaming `users.models.user.EmailRequiredUserManager`
  (migrations import it by path).
- Removing a constraint, lowering the coverage, diff-coverage or mutation
  thresholds, or relaxing ruff, mypy, import-linter or `tests/test_test_quality.py`
  checks.
