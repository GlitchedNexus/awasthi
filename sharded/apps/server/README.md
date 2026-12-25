# Sharded server

Django + Django REST framework API, backed by PostgreSQL.

| Concern | Tool |
|---|---|
| Python and dependencies | [uv](https://docs.astral.sh/uv/) (Python 3.14, pinned in `.python-version`) |
| Web framework | Django 6.1, Django REST framework |
| API authentication | django-oauth-toolkit (OAuth 2.1: this server issues and checks tokens), django-cors-headers |
| API docs | drf-spectacular (OpenAPI 3) |
| Database | PostgreSQL 18 in Docker (`compose.yaml`), psycopg 3, django-pgtrigger (triggers declared on models), django-pghistory (change history) |
| Formatting and linting | ruff |
| Type checking | mypy (strict) with `django-stubs` and `djangorestframework-stubs` |
| Import rules | import-linter |
| Tests | pytest, pytest-django, pytest-cov, pytest-xdist, pytest-randomly, factory-boy |
| Test quality | diff-cover (coverage of changed lines), mutmut (mutation testing) |

This file is the reference for how the server is built and the conventions to
follow. Coding agents: also read [`AGENTS.md`](AGENTS.md), which is the short
list of rules.

---

## Getting started

Requires [uv](https://docs.astral.sh/uv/) and Docker. Run everything from
`apps/server` (or use the `server-*` / `db-*` targets in the repo-root
`Makefile`, which call into this one).

```sh
cp .env.example .env    # then edit; set POSTGRES_PORT if 5432 is taken
make install            # create .venv and install dependencies
make db-up              # start Postgres and wait until it is healthy
make migrate            # create the tables
make dev                # http://127.0.0.1:8000
```

| URL | What |
|---|---|
| `/api/health/` | Liveness check (public) |
| `/api/v1/...` | The API, version 1 (needs a bearer token; see "API authentication") |
| `/o/authorize/`, `/o/token/` | OAuth 2.1 authorization server |
| `/accounts/login/` | Sign-in page for the OAuth authorization step |
| `/api/docs/` | Swagger UI |
| `/api/redoc/` | ReDoc |
| `/api/schema/` | Raw OpenAPI schema |
| `/admin/` | Django admin (`uv run python manage.py createsuperuser` first) |

## Commands

All configuration comes from `.env`. Django loads it itself, so it applies to
every command (`make`, `uv run pytest`, `uv run python manage.py ...`, editor
test runners), and `docker compose` reads it for `compose.yaml`. Environment
variables override it, including ones passed to make, e.g.
`make db-up POSTGRES_PORT=5433`, `make dev PORT=9000`.

| Command | What it does |
|---|---|
| `make install` | `uv sync`: install dependencies into `.venv` |
| `make format` | Format and apply automatic lint fixes |
| `make lint` | Check formatting, lint and import rules; changes nothing |
| `make typecheck` | mypy, strict |
| `make migrations-check` | Fail if a model change has no migration (starts the database) |
| `make test` | Run the test suite (starts the database if it isn't running) |
| `make test-parallel` | Same, across all CPU cores (starts the database too) |
| `make coverage-diff` | Fail unless every line changed since `origin/main` is run by a test (`DIFF_BASE=...` to compare elsewhere). Uses the last `make test` |
| `make mutate` | Mutation testing; fail if any mutant survives (see "Test quality") |
| `make check` | `lint` + `typecheck` + `migrations-check` + `test` + `coverage-diff` + `mutate`: **what must pass before merging** |
| `make dev` | Dev server with auto-reload (`config.settings.dev`): uvicorn serving the API, the admin and `/mcp` |
| `make run` | Server with production settings, no reload; needs `DJANGO_SECRET_KEY`. Not a production server |
| `make makemigrations` / `make migrate` | Create / apply migrations |
| `make schema` | Write and validate `openapi.yaml` |
| `make db-up` / `make db-down` | Start / stop Postgres |
| `make db-logs` / `make db-shell` | Follow Postgres logs / open `psql` |
| `make db-reset` | **Delete all local data**, then start a fresh database |

CI (`.github/workflows/sharded.yml` at the root of the git repository) runs
`uv sync --locked` and `make check` on every pull request to `main` and every
push to `main` or `sharded` that touches `sharded/`, with Postgres from
`compose.yaml` and no `.env` (settings fall back to their defaults).
`coverage-diff` compares against the pull request's target branch (`main` on
pushes), and mutmut's `mutants/` results are cached between runs, so only
mutants affected by a change run again.

## Project layout

```
apps/server/
  manage.py
  config/                 # project wiring, not an app
    settings/
      base.py             # everything shared
      dev.py  test.py  prod.py
    urls.py               # root URLconf
    asgi.py               # Django, and the MCP server at /mcp
    wsgi.py               # Django only (no /mcp)
  core/                   # cross-cutting code: health check, service errors, shared bases
    exceptions.py         # ServiceError and subclasses, raised by services
    exception_handler.py  # turns them into API responses
    models/               # abstract bases only (TimeStampedModel); no tables
    validators.py         # shared validators (validate_dns_label)
    history.py            # track_history: change history for a model
    authentication.py     # OAuth2Authentication: bearer tokens, 401 challenges, history context
    permissions.py        # HasTokenScope and the scope names
    schema.py             # how the OpenAPI schema describes authentication
    views/
      __init__.py         # re-exports every view
      health.py
    urls.py
  users/                  # custom User model; /api/v1/users/ (me, me/agents/)
    models/
      __init__.py         # re-exports every model
      user.py
      auth_history.py     # proxies that record history of Django's auth tables (roles, permissions)
      oauth_history.py    # proxy that records history of registered OAuth clients, and who connected them
    services/  serializers/  views/  urls.py
    templates/            # sign-in and OAuth consent pages
    admin.py
    migrations/
  deployments/            # Immutable configuration revisions and deployment targets
  provisioning/           # Namespace ownership, reconciliation and observations
  profiles/               # Shared resource quotas for placements
  environments/           # Application environments and cluster placements
  clusters/               # Kubernetes targets and readiness observations
  integrations/kubernetes/ # Kubernetes Python SDK with per-context clients
  teams/                  # Team and TeamMembership; teams own applications (slugs may become label values)
    models/  services/  serializers/  views/  urls.py  admin.py  migrations/   # /api/v1/teams/
  registry/               # Application: registration and lifecycle (draft -> submitted -> approved ...)
    models/  services/  serializers/  views/  urls.py  admin.py  migrations/   # /api/v1/registry/
  approvals/              # ApprovalDecision: reviewers' decisions, the only way to approve
    models/  services/  serializers/  views/  urls.py  admin.py  migrations/   # /api/v1/approvals/
  agents/                 # the MCP server (/mcp): users' agents work through tools; no models
    tools/                # one module per resource, each listing its TOOLS; base.py: what they share
    gate.py               # in front of /mcp: origin, token for /mcp, scope per tool
    server.py             # builds the SDK's app; with_mcp() routes /mcp beside Django
  tests/                  # unit tests mirror the source tree; feature tests in tests/features/
  compose.yaml            # local Postgres
  pyproject.toml          # dependencies and all tool configuration
  uv.lock                 # exact versions; always committed
```

---

## Kubernetes clusters

After `make migrate`, grant operators the Django permission
`clusters.manage_clusters`. All cluster endpoints require it, alongside the
usual `registry:read` or `registry:write` token scope.

Each cluster code is an immutable DNS label and must match a trusted kubeconfig
context on the server. Use a dedicated server kubeconfig with one context per
target and access to GET /readyz. Keep credentials outside Sharded. Never
repoint a registered context at another cluster.

Sharded uses the Kubernetes Python SDK. Set `KUBECONFIG` before starting
the server or worker, or use the service account's `~/.kube/config`. Each
readiness probe opens a client for the requested context. Each deployment
pass reuses one client for the placement's namespace, workloads and health
checks, then closes the connection pool. The adapter never switches the
process default or writes back to the kubeconfig. It requires no `kubectl`
binary. Credentials and any authentication helpers must be available to the
process using that context.

For Minikube, register with
`POST /api/v1/clusters/` using this JSON body.

```json
{"code":"minikube","name":"Local development","provider":"minikube","region":"local"}
```

- GET the collection or `/api/v1/clusters/minikube/` for the last observation.
- PATCH the detail URL to change name, region or enabled. Registration defaults
  to enabled. Disabled targets remain available for diagnostics.
- POST `/api/v1/clusters/minikube/check/` to probe the API server on demand.
  Health starts as `unknown`. A completed check returns HTTP 200 with
  `checked_at` and either `ready` or `failed`. Missing kubeconfig files, unknown
  contexts, denied access and timeouts also produce `failed`. Inspect the
  context locally to diagnose failures. This check does not assess node
  capacity or workload health.

## Environments and placements

Each approved application can have several environments. An environment may
have zero or more placements, one per cluster. The API reserves names in
PostgreSQL. It does not contact Kubernetes or create namespaces.

| Endpoint | GET | POST |
|---|---|---|
| `/api/v1/environments/payments/` | List environments | Create with `{"code":"dev"}` |
| `/api/v1/environments/payments/dev/` | Inspect environment | — |
| `/api/v1/environments/payments/dev/placements/` | List targets | Assign with `{"cluster":"minikube"}` |

The owning team, org admins and cluster managers can read these records for
catalog applications. Team maintainers and org admins create environments.
Only operators with `clusters.manage_clusters` can assign enabled clusters.
Both writes require an approved application. Suspending an application or
disabling a cluster preserves existing reservations. The usual
`registry:read` and `registry:write` scopes apply.

Environment codes are immutable DNS labels up to 12 characters. Sharded
derives `payments-dev` from the application and environment codes. Two
applications that derive the same namespace cannot claim it on the same
cluster. A duplicate assignment or name collision returns HTTP 409.
The application code `kube` cannot host environments because every resulting
namespace would have the reserved `kube-` prefix.

## Resource profiles

A placement references one shared profile. Its limits cap the namespace on
that cluster. They do not start pods or set replica counts. Existing placements
and new ones that omit `profile` use `small`. Initial values are below.

| Profile code | Max pods | CPU in millicores | Memory in MiB |
|---|---:|---:|---:|
| micro | 5 | 1000 | 1024 |
| small | 10 | 2000 | 2048 |
| medium | 25 | 4000 | 8192 |
| large | 50 | 8000 | 16384 |

Signed-in users can browse `GET /api/v1/resource-profiles/` or look up one
profile at `GET /api/v1/resource-profiles/small/` with `registry:read`.
Cluster managers with `registry:write` can create a named custom profile by
sending this JSON to `POST /api/v1/resource-profiles/`. Codes are immutable
DNS labels. All three limits must be positive integers.

```json
{"code":"preview","max_pods":3,"cpu_millicores":750,"memory_mib":512}
```

- Assign at creation with `POST /api/v1/environments/payments/dev/placements/`
  and `{"cluster":"minikube","profile":"preview"}`.
- Change one placement with `PATCH /api/v1/environments/payments/dev/placements/minikube/`
  and `{"profile":"medium"}`. This preserves its namespace and ownership.
  Assignment requires an approved app and an enabled cluster.
- Change **all placements sharing a profile** with
  `PATCH /api/v1/resource-profiles/preview/` and e.g. `{"max_pods":5}`.
  Create a separate profile to avoid changing other placements.

The worker reads the current limits on each pass and repairs the managed
ResourceQuota for eligible placements. Provisioning status reports the last
observation. A profile edit can take until the next pass to appear in Kubernetes.

## Deployment configurations

Each application has one configuration history shared by its environments.
Publishing records a complete snapshot in PostgreSQL. It does not select a
placement, change a quota, pull images, start pods or contact Kubernetes.
Applications can publish before their first environment exists.

| Method | Endpoint | Result |
|---|---|---|
| POST | `/api/v1/deployments/payments/revisions/` | Validate and append a snapshot |
| GET | `/api/v1/deployments/payments/revisions/` | Paginated history, newest first |
| GET | `/api/v1/deployments/payments/revisions/latest/` | Latest snapshot or 404 |
| GET | `/api/v1/deployments/payments/revisions/1/` | A specific snapshot or 404 |

Visibility follows environments. The owning team, org admins and cluster
managers can read configurations of approved apps with `registry:read`.
Only owning-team maintainers and org admins with `registry:write` can publish,
and only while the application is approved. Revisions retain the author and
creation time. PostgreSQL blocks updates and deletes.

To create the first revision, send this JSON body with the POST request.

```json
{
  "base_revision": 0,
  "config": {
    "apiVersion": "sharded.io/v1alpha1",
    "kind": "ApplicationConfig",
    "workloads": {
      "api": {
        "type": "web",
        "image": "registry.example.com/payments:1.0.0",
        "replicas": 2,
        "ports": [{"name": "http", "containerPort": 8000}],
        "limits": {"cpu_millicores": 250, "memory_mib": 256},
        "env": {"LOG_LEVEL": "info"},
        "secrets": {"DATABASE_URL": {"secretRef": "payments-db", "key": "url"}}
      },
      "jobs": {
        "type": "worker",
        "image": "registry.example.com/payments:1.0.0",
        "command": ["python", "worker.py"],
        "limits": {"cpu_millicores": 250, "memory_mib": 128}
      }
    }
  }
}
```

The response includes `application`, `number`, normalized `config`, `created_by`
and `created_at`. Each successful POST gets a new number starting at 1.
For edits, set `base_revision` to the number you read. A newer save returns
409 so you can review it before retrying. Omitting the precondition appends
unconditionally. To restore an earlier configuration as a new revision,
resubmit its `config` with the current revision number.

- Use one or more DNS-label workload names. Each workload requires an image
  with an explicit tag or SHA-256 digest, a type and positive per-replica
  limits. A tag can move. Use a digest to pin the image bytes.
- Replicas default to one and can be zero. Web workloads require at least
  one port. Port names and numbers must each be unique within a workload.
  Commands and ports default to empty lists. Environment variables and
  secret references default to empty maps.
- Keep credentials out of commands, images and `env`. These fields are
  stored verbatim in immutable history and are visible to readers. Use
  `secrets` for references to existing Kubernetes secret names and keys.
  The API rejects literal values in that map.
- The schema is in `deployments/schemas/v1alpha1.py`. Validation covers
  configuration shape and consistency. Image availability, secret existence
  and placement capacity are outside this step.

## Deployment execution

Publishing a revision never queues it automatically. An owning-team maintainer
or org admin can use `registry:write` to send a request to
`POST /api/v1/deployments/payments/targets/` with this JSON body.

```json
{"environment":"dev","cluster":"minikube","revision":1}
```

The API returns 202 and records one desired revision per placement. Send
another revision number to update or roll back just that placement. Use
`GET /api/v1/deployments/payments/targets/` with `registry:read` to list the
latest requests and observations. Visibility follows the environment rules.

Both the placement and revision must belong to the approved application.
The cluster must be enabled. Sharded checks the total replicas and sums
CPU and memory limits multiplied by each workload's replica count against
the placement profile. The check does not reserve capacity or account for
other resources, terminating pods or cluster scheduling constraints. Web
workload names must start with a letter for Service compatibility.

Run the worker separately from the API. Use a trusted server kubeconfig
and review all queued targets before starting it. The worker uses the
namespace permissions below, plus get, list, create and patch access to
apps/v1 deployments and core/v1 services, plus list access to core/v1 pods
in the target namespaces. Only
grant deployment access to teams trusted to run code and read workload
secrets in their own namespaces.

```sh
uv run python manage.py reconcile_deployments          # One pass over all targets
uv run python manage.py reconcile_deployments --watch  # Repeat 30 seconds after each pass
```

The worker rechecks eligibility and reconciles the namespace baseline
before applying workloads. It creates one Deployment per workload using
`sharded-workload`, sets requests equal to limits and exposes web workloads
through ClusterIP Services. No public ingress is created. Rolling updates
use zero surge and one unavailable replica, so a single replica can have
downtime. Removed workloads scale down to zero. Removed Services stop
selecting managed pods. These objects are retained for rollback.

| Status | Meaning |
|---|---|
| `queued` | Waiting for the worker to process the latest request. |
| `blocked` | Eligibility or quota check failed. Existing workloads remain in place. |
| `conflict` | A resource name or ownership check failed. |
| `failed` | A Kubernetes operation failed. Partial changes can remain until the next pass. |
| `applied` | Kubernetes accepted the requested objects. See `rollout` for availability. |

Use one worker per control plane. The worker rechecks intent after namespace
provisioning and guards writes with object IDs and versions. Changes already
in flight can finish after a newer request is saved. Subsequent passes retry
and converge on the current target. The one-shot command exits nonzero if
any target was not applied.

### Rollout health and events

Each new request clears `rollout` to `{}`. After applying resources the
worker reads Deployments and pods for the placement. Check `rollout.state`
alongside `status`. A successful one-shot command can still report a
progressing or degraded rollout.

| State | Meaning |
|---|---|
| `ready` | All controllers observed the current generation, replica counts match the request and all expected pods are running and ready. This includes scaling to zero once active pods are gone. |
| `progressing` | The controller or pods have yet to converge. |
| `degraded` | At least one workload has a failure reason, is missing or differs from the requested spec. |
| `unknown` | See `rollout.reason`. For example, `ObservationUnavailable` means the worker could not read health after applying the workload. |

`rollout.workloads` is keyed by workload name. Each entry lists its state,
desired, updated, ready and available replica counts, reasons and pods.
Pod entries contain name, phase, readiness, restart count including init
containers and selected reasons such as `ImagePullBackOff` or `OOMKilled`.
Terminating pods are ignored. Health describes the latest worker pass.
Check `updated_at` for freshness.

Use `GET /api/v1/deployments/payments/events/` with `registry:read` for a
paginated timeline across the application's placements, newest first.
Sharded records changes to the request, status or health in append-only
history. Identical observations add no events. Polling can miss short-lived
transitions. Raw Kubernetes messages, logs and environment values are
excluded from health reports.

## Namespace provisioning

Run `make migrate` before starting the worker. Provide a trusted kubeconfig
with contexts matching cluster codes. The worker needs the following
permissions on each target. Keep its credentials separate from the API
server's readiness credentials. The worker never patches or deletes namespaces.

| API group | Resource | Verbs |
|---|---|---|
| Core | namespaces | get, create |
| Core | resourcequotas, serviceaccounts | get, create, patch |
| networking.k8s.io | networkpolicies | get, create, patch |

From `apps/server`, run one of these commands in a separate process.

| Command | Behavior |
|---|---|
| `make provision` | Visit all placements once. Exit nonzero for conflicts or failures. |
| `make provision-watch` | Run a pass, wait 30 seconds and repeat until stopped. |

For example, a placement for `payments/dev` on `minikube` creates
`payments-dev` on that context when the worker runs. Each pass checks the
current application approval and cluster enablement before contacting the
target. An in-flight Kubernetes request can finish after a status change.
A missing namespace is recreated on a later pass, including after manual
deletion. Restoring a namespace does not restore its contents.

Use `GET /api/v1/provisioning/namespaces/` with `registry:read` to inspect
placements visible to you under the same access rules as environments.
Results include application, environment, cluster, namespace, status and
the last observation time. Check the timestamp when diagnosing a stopped worker.

| Status | Meaning |
|---|---|
| `pending` | No completed pass yet. |
| `paused` | Cluster disabled or application outside approved status. |
| `ready` | The namespace is active and all three managed resources match. |
| `conflict` | Reserved name or ownership differs. Investigate before making changes. |
| `failed` | Kubernetes could not confirm readiness. Check context, access and namespace phase. |

The worker persists a unique owner ID before creation and compares it along
with placement, application, environment and managed-by labels on every pass.
These labels help avoid accidental adoption. Restrict who may edit them.
The worker retries failures and conflicts on later passes.

### Managed namespace resources

The next worker pass applies these defaults to **existing and new eligible
placements**. Review existing workloads and ingress routes before upgrading.
The worker takes quota limits from each placement’s resource profile.

| Resource | Name | Behavior |
|---|---|---|
| NetworkPolicy | `sharded-ingress` | Selects all pods and allows ingress from pods in the same namespace. Leaves egress unchanged. |
| ResourceQuota | `sharded-quota` | Caps non-terminal pods and aggregate CPU and memory limits using the placement profile. |
| ServiceAccount | `sharded-workload` | Disables automatic API token mounting. Sharded adds no role bindings. |

Workloads must select `serviceAccountName: sharded-workload` and specify CPU
and memory limits for each container unless the cluster supplies defaults.
The namespace's default service account remains unchanged. The namespace-only worker does
not deploy workloads.

Network enforcement requires a network plugin that supports NetworkPolicy.
Other policies can allow additional traffic. For example, a gateway in
another namespace may need a separate allow policy. Ready status verifies
the Kubernetes objects, not packet delivery.

The worker creates missing resources and checks ownership before repairing
each one. It owns the entire quota and network policy specs and only the
token mounting setting on the service account. Repairs check the observed UID
and resource version. A competing change fails the pass for that placement
and triggers a fresh read on the next pass. Partial successes are retained.
If a named object has different ownership labels, the worker reports a
conflict and leaves that object alone.

## Conventions

### Dependencies

- Add with `uv add <pkg>` (runtime) or `uv add --dev <pkg>` (tooling, tests).
  Never `pip install`, and never edit versions in `pyproject.toml` by hand.
- Commit `pyproject.toml` and `uv.lock` together.
- Packages without type information need stubs (`uv add --dev types-<pkg>`) or
  a narrowly scoped `[[tool.mypy.overrides]]` in `pyproject.toml`, with a
  comment saying why.

### Settings

- `config/settings/base.py` holds everything shared. `dev.py`, `test.py` and
  `prod.py` start with `from .base import *` and override only what differs.
- Which file is used:

  | Entry point | Settings |
  |---|---|
  | `manage.py` (`make dev`, `make migrate`, ...) | `config.settings.dev` |
  | pytest, mypy | `config.settings.test` |
  | `wsgi.py`, `asgi.py`, `make run` | `config.settings.prod` |

  Override with `DJANGO_SETTINGS_MODULE`.
- Anything that differs between deployments (secrets, hosts, database) comes
  from an environment variable, read with the `env()`, `env_bool()` and
  `env_list()` helpers in `base.py`. Every new variable goes into
  `.env.example` with a safe example value.
- `.env` is loaded by `load_dotenv()` at the top of `base.py`. Variables
  already in the environment win, so CI and deployments set real environment
  variables and need no `.env`.
- In `.env`, wrap values containing spaces, `#` or `$` in single quotes (e.g.
  a secret key from Django's generator); otherwise `docker compose` treats `$`
  as a variable reference.
- `prod.py` refuses to start without `DJANGO_SECRET_KEY`. Never commit a real
  secret; `.env` is git-ignored.
- `django_stubs_ext.monkeypatch()` in `base.py` lets generic Django classes be
  subscripted at runtime (e.g. `UserAdmin[User]`). Do not remove it.

### Database

- PostgreSQL only, in every environment including tests. Don't add SQLite
  fallbacks: behaviour (constraints, case handling, locking) differs.
- The container's host port is `POSTGRES_PORT`; Django reads the same
  variables (`POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`,
  `POSTGRES_HOST`, `POSTGRES_PORT`), so they can't disagree.
- The container applies `POSTGRES_DB`, `POSTGRES_USER` and
  `POSTGRES_PASSWORD` **only when its data volume is first created**. Change
  them later and Django uses the new values while the database keeps the old
  ones, so logins fail. Apply changes with `make db-reset`, which deletes all
  local data.
- Data rules that must always hold are enforced **in the database** with
  constraints, not only in forms or serializers. Model validation (`blank`,
  validators) runs only in forms, serializers and `full_clean()`, never on
  `save()`, `create()`, `bulk_create()` or `update()`.
- Name constraints `<app>_<model>_<rule>`, e.g. `users_user_email_not_empty`,
  so database errors are self-explanatory.

### Apps

Each Django app is a top-level package in `apps/server`. To add one:

1. `uv run python manage.py startapp <name>`
2. Replace the generated `models.py` and `views.py` with `models/`,
   `serializers/` and `views/` packages (see "One module per resource"), plus
   `services/` once the app has business logic (see "Services"), and delete
   the generated `tests.py`: tests live in `tests/<name>/`.
3. Add `"<name>"` to the `# Local` section of `INSTALLED_APPS` in `base.py`.
4. If it has endpoints, give it a `urls.py` with `app_name = "<name>"` and add
   it to `api_v1` in `config/urls.py` (served at `api/v1/<name>/`; reversed as
   `"v1:<name>:<url name>"`).
5. Create `tests/<name>/__init__.py` and its test modules.
6. Register it with the import rules in `pyproject.toml`
   (`[tool.importlinter]`): add it to `root_packages` and to every contract
   list commented `# apps`. Until then its imports aren't checked.
7. Add it to `source_paths` in `[tool.mutmut]` in `pyproject.toml`, so
   mutation testing covers it.
8. Decide which of its models get `@track_history()`, and which fields they
   must not record (see "History").

### One module per resource

A *resource* is one thing the app manages, usually one model (`User`,
`Order`). Models, serializers, services and views are **packages from the
start**, with one module per resource, named after it in lowercase singular:

```
<app>/
  models/
    __init__.py        # re-exports: from <app>.models.order import Order
    order.py           # Order (+ its manager/queryset)
  serializers/
    __init__.py
    order.py           # OrderSerializer, OrderCreateSerializer, OrderUpdateSerializer
  services/
    __init__.py
    order.py           # place_order(), cancel_order()
  views/
    __init__.py
    order.py           # OrderViewSet
  urls.py
  admin.py
```

- Every class lives in its resource's module: all of a resource's serializers
  share one file, and so do its services and its views. Don't create one file per class.
- Each package's `__init__.py` re-exports its public classes and lists them in
  `__all__`, so the rest of the code imports from the package
  (`from orders.serializers import OrderSerializer`).
- Packages are only created when the app has something to put in them: an app
  without endpoints has no `serializers/` or `views/`, and an app without
  business logic has no `services/`.
- `urls.py` and `admin.py` stay single modules (they are short and
  app-wide).

### Models

- Follow "One module per resource": `<app>/models/<resource>.py`, re-exported
  in `<app>/models/__init__.py`.
- Django only discovers models imported in `models/__init__.py`. **A model
  not re-exported there gets no migration and no table.**
- Annotate custom managers on the model so mypy knows their methods:
  `objects: ClassVar[MyManager] = MyManager()`.
- Every model with a meaningful identity defines `__str__`.
- Models extend `core.models.TimeStampedModel` (`created_at`, `updated_at`)
  unless they have a reason not to.
- Identifiers that may become Kubernetes names (team slugs, application codes) use
  `core.validators.validate_dns_label` on the field **and** a `CheckConstraint`
  on `DNS_LABEL_PATTERN`, with `max_length` at most `DNS_LABEL_MAX_LENGTH`
  (application codes use 50, leaving room for an environment suffix).
- Rules a `CheckConstraint` can't express, because they compare a row before
  and after a change (a field that must never change, rows that can't be
  deleted in some state), are triggers declared with
  [django-pgtrigger](https://django-pgtrigger.readthedocs.io/) in
  `Meta.triggers`, next to the constraints; `makemigrations` generates them.
  Use `pgtrigger.Trigger` with a `pgtrigger.Q` condition and a function that
  raises `check_violation` with the rule's `<app>_<model>_<rule>` name first in
  the message (see `registry/models/application.py`), so Django reports it as
  an `IntegrityError` like a constraint. Don't use pgtrigger's `Protect` or
  `ReadOnly`: they raise a generic error (`InternalError`) that doesn't name
  the rule.
- Do not move or rename a manager that has `use_in_migrations = True` (such as
  `EmailRequiredUserManager`): migrations import it by its full path.

### History

Changes to business data are recorded with
[django-pghistory](https://django-pghistory.readthedocs.io/): decorate the
model with `@track_history()` (`core/history.py`) and run `make
makemigrations`. Database triggers then copy the row into an event table next
to the model (`<Model>Event`, e.g. `teams.TeamEvent`) on every insert, every
update that changes a recorded field, and every delete.

- **Nothing skips it**: services, the admin, bulk `update()`s and the shell are
  all recorded, and a deleted row keeps its history.
- **Who and where**: `pghistory.middleware.HistoryMiddleware` attaches the
  logged-in user's id and the URL to every change made in a request. Scripts
  and the shell can set their own: `with pghistory.context(user=..., reason=...):`.
  DRF authenticates after middleware runs, so `core.authentication` adds the
  API user, and the OAuth client acting for them (`client`, `client_id`), to
  that context: history shows "alice, through Claude".
- **History can't be changed or deleted**: each event table has
  `<app>_<model>event_no_update` / `_no_delete` triggers.
- **Tracked**: `Team`, `TeamMembership`, `Application`, `User` (without
  `password` and `last_login`), registered OAuth clients (without
  `client_secret`; tokens and grants aren't tracked), and Django's auth tables: who is in which
  group, who has which permission directly, groups themselves, and what each
  group grants. `ApprovalDecision` isn't: decisions can't change, so the table
  is its own history. Nor are sessions (they hold login data), the admin log,
  or permissions and content types (generated from code).
- **Tables we don't own** (Django's or a library's, including the automatic
  link tables of many-to-many fields) are tracked through a proxy model in one
  of our apps: another class for the same table, which gets the triggers and
  keeps the migration in our app. See `users/models/auth_history.py`; give
  proxies `default_permissions = ()` so they add nothing to grant.
- `updated_at` is never recorded: each event has its own time
  (`pgh_created_at`), and saves that change nothing record nothing.
- **Never record secrets**: pass `exclude=[...]` for fields such as password
  hashes or tokens.
- **Browse it** in the admin under "Pghistory → Events": filter by model,
  object or user.
- Event tables grow without limit; pruning isn't set up yet.

### Migrations

- Every model change gets a migration: `make makemigrations`, then review the
  generated file. `make check` fails if one is missing.
- Commit migrations with the model change that needs them.
- Once a migration is committed and shared, never edit or delete it; add a new
  one. Unshared local migrations may be regenerated (then `make db-reset`).

### Users

- The user model is `users.User` (`AUTH_USER_MODEL = "users.User"`). It extends
  Django's `AbstractUser`: login is by username.
- Never import `django.contrib.auth.models.User`. Use
  `settings.AUTH_USER_MODEL` in foreign keys and `get_user_model()` in code
  that might be reused; inside this project `from users.models import User` is
  fine.
- **Email is required and unique, ignoring case**, enforced at three levels:
  1. `User.objects.create_user()` / `create_superuser()` raise `ValueError`
     without an email.
  2. Database constraints: `users_user_email_not_empty` (no `""`; NULL is
     already rejected) and `users_user_email_ci_unique` (unique on
     `Lower("email")`).
  3. The admin "add user" form requires it.
- Emails are stored as typed; only uniqueness ignores case.
- Look users up by email with `User.objects.get_by_email(email)`. Avoid
  `email__iexact`: on Postgres it can't use the unique index.
- DRF serializers do **not** check the case-insensitive constraint on their
  own. Every input serializer that writes `email` must validate uniqueness
  itself (see the `validate_email` example under "Serializers"), or the client
  gets a database error.
- Create users with `create_user()`, never `User.objects.create()` or by
  setting `user.password`: only the manager hashes the password.
- **Don't delete users; deactivate them**: untick "Active" in the admin
  (`is_active = False`). They can no longer log in, their API tokens stop
  working on the next request (`core.authentication` checks), and records that
  point to them stay. Deleting a user with team memberships fails anyway
  (`on_delete=PROTECT`).
- **Roles are groups**, created by migrations: "Reviewers" (decide on
  applications, `approvals.decide`) and "Org admins" (manage any team,
  `teams.manage_any_team`). Add people to them on their user page in the
  admin, and tick "Staff status" there too: groups grant
  permissions, but only that flag lets someone log in to the admin. Superusers
  already have every permission.
- Who gets or loses a role or permission, and what each group grants, is
  recorded (see "History").
- **Reviewers can't decide on their own team's applications**, superusers
  included. `APPROVALS_ALLOW_SELF_REVIEW = True` in `dev.py` lifts that locally,
  so one person can try the whole flow; it is `False` everywhere else.
- **Deactivating is never refused**, so access can always be removed at once.
  Apps deal with inactive users themselves instead of blocking it: count only
  active users where it matters, and make the resulting state visible and fixable
  (for example, `Team.objects.without_active_maintainer()`).

### API (Django REST framework)

- Endpoints live under `/api/v1/<app>/`: URL-path versioning, DRF's
  `NamespaceVersioning` (`request.version` is `"v1"`). Infrastructure stays
  unversioned: `/api/health/`, `/api/schema|docs|redoc/`, `/o/`, `/.well-known/`.
  A breaking change gets a new version beside the old one.
- Defaults, set in `REST_FRAMEWORK` in `base.py`:
  - **A bearer token is required** (see "API authentication"). Public endpoints
    must opt out explicitly with `permission_classes = [AllowAny]` (see
    `core/views/health.py`).
  - **The token must have the request's scope** (`core.permissions.HasTokenScope`).
    A view that sets `permission_classes` replaces the defaults, so keep them:
    `[*api_settings.DEFAULT_PERMISSION_CLASSES, IsReviewer]`
    (`tests/test_project.py` checks every `/api/v1/` view).
  - Page-number pagination, 50 per page.
  - JSON only; the clickable browsable API is enabled in `dev.py` only.
- Every endpoint must appear correctly in the OpenAPI docs. When
  drf-spectacular can't infer a request or response shape (e.g. an `APIView`
  without a serializer, or an action whose input and output serializers
  differ), describe it with `@extend_schema`. Run `make schema` to check for
  warnings.
- **Natural keys in URLs** where a resource has one: `/teams/<slug>/`. Things
  that only exist inside another resource nest under it, by id:
  `/teams/<slug>/members/<id>/` (an id from another team is a 404 there).
- **Who sees what.** Teams and members: everyone signed in. Applications:
  everyone sees the catalog (`registry.models.application.CATALOG_STATUSES`:
  approved, suspended, decommissioned); the owning team's members, reviewers
  and org admins also see drafts, reviews and rejections. A manager method
  says it once (`Application.objects.visible_to(user)`), and every view and
  tool starts from it, so something hidden is a 404 just like something that
  doesn't exist. One leak is accepted: registering a code a hidden draft
  holds is a 409, because codes are unique. Review decisions
  (`ApprovalDecision.objects.visible_to`) are stricter: only the owning team,
  reviewers and org admins see them, even on a catalog application, since a
  review's comments are between the team and its reviewers.
- **Reviews**: `POST /approvals/decisions/` records a decision through
  `decide()`, which moves the application on (`write_scope = REVIEW_SCOPE`).
  `GET /approvals/queue/` is a reviewer's queue: submitted applications,
  longest waiting first, without their own teams' (`review_queue()`), each with
  the `outcomes` they may record.
- **Lifecycle changes are actions**, not field writes: `status` is read-only,
  and `POST /applications/<code>/submit/` (`withdraw`, `decommission`) calls
  the matching service and responds with the application.
- **Who is asking**: `users.views.signed_in_user(request)` gives the request's
  `User`, typed, for passing to services.
- **Say what the user may do.** Output serializers carry a read-only `can`
  object (`"can": {"manage": true}` on a team; on an application, which of
  `TEAM_ACTIONS` its status allows, plus `editable_fields`), so clients don't
  re-implement the rules. It only guides clients: services still check every request.
- **No query per row.** Lists annotate what they need in one query (e.g.
  `Team.objects.with_can_manage(user)`, which mirrors `Team.can_be_managed_by`
  and is tested against it) and `select_related` what they show. Each list's
  feature tests pin its query count with `django_assert_num_queries` for one
  and several rows.
- **List filters** are query parameters validated by a
  `<Resource>FilterSerializer` (a bad value is a 400 with the field's error),
  applied in `get_queryset()` and documented with
  `@extend_schema(parameters=[<Resource>FilterSerializer])`. Free-text search
  uses DRF's `SearchFilter`. (django-filter isn't used: it has no type
  information, and its stubs are years behind.)
- **PATCH is a partial update**, so DRF skips `required`: an input serializer
  whose field is the whole change checks for it in `validate()` (see
  `TeamMembershipUpdateSerializer`). There is no `PUT`
  (`http_method_names`).

### API authentication

OAuth 2.1, with this server as both the authorization server
([django-oauth-toolkit](https://django-oauth-toolkit.readthedocs.io/), under
`/o/`) and the resource server. The same tokens serve the web app and, later,
users' agents over MCP (see "MCP"), which requires OAuth 2.1.

- **Clients** are registered in the admin ("Django OAuth Toolkit →
  Applications"). The web app is a *public* client with the *authorization
  code* grant and its exact redirect URIs.
- **Redirect URIs** must be https, except back to the user's own machine
  (`127.0.0.1`, `::1`, `localhost`), where plain http is allowed on any
  port: command-line agents receive the code on a port they pick at sign-in
  (RFC 8252), and a local web app runs on `http://127.0.0.1:5173`.
  `localhost` is permitted but not recommended by RFC 8252 (section 8.3: a
  name can resolve elsewhere); it's allowed because many command-line agents
  sign in through `http://localhost:<port>/callback` and can't be told
  otherwise. Any other http redirect is refused at sign-in
  (`core.oauth2_validator`), even if it was registered.
- **Signing in**: the client sends the browser to `/o/authorize/` with S256
  PKCE (required; `plain` and no PKCE are refused). The user signs in at
  `/accounts/login/` (a session on this origin, used only for this step),
  allows the client on the consent page, and the client exchanges the code at
  `/o/token/`. Access tokens last 15 minutes; refresh tokens rotate, and
  reusing an old one revokes the whole family.
- **Calling the API**: `Authorization: Bearer <token>`, never in the URL. No
  cookies, so no CSRF, and the web app's domain doesn't matter.
- **Connected apps and agents**: `GET /api/v1/users/me/agents/` lists the
  clients holding a token that still works for the signed-in user
  (`OAuthClient.objects.connected_to`), with their scopes; `DELETE
  .../agents/<id>/` disconnects one (`users.services.disconnect_agent`): its
  tokens and unused codes are revoked, so its next request gets a 401 and it
  must ask on the consent page again. Disconnecting is a write, so it needs
  `registry:write`; an agent with that scope could also disconnect the user's
  other agents (a token can't yet tell the web app from an agent).
- **Scopes** limit what a client may do for its user. The user's own
  permissions still apply on top (services check them):

  | Scope | Lets a client | Needed by |
  |---|---|---|
  | `registry:read` | see what the user can see | every read |
  | `registry:write` | change teams and applications the user manages | writes, unless the view sets `write_scope` |
  | `registry:review` | record review decisions as the user | views with `write_scope = REVIEW_SCOPE` |

  Clients get `registry:read` unless they ask for more. The consent page warns
  before granting `registry:review`.
- **Refusals** follow RFC 6750 and RFC 9728, so clients can find their way:
  no or a bad token gets `401` with `WWW-Authenticate: Bearer ...,
  resource_metadata="<origin>/.well-known/oauth-protected-resource/api"`; a
  missing scope gets `403` with `error="insufficient_scope", scope="..."`.
- **Discovery**: `/.well-known/oauth-protected-resource/api` (the API's
  metadata: resource `<origin>/api`, authorization server, scopes) and
  `/.well-known/oauth-authorization-server` (endpoints, S256 only).
- **Audience** (RFC 8707): a token issued for another resource (such as the
  MCP endpoint) isn't accepted by the API.
- **Agents register themselves** with Client ID Metadata Documents
  (`CIMD_ENABLED`): their `client_id` is an https URL describing them, which
  this server fetches. Anyone may register, but nothing happens until a user
  allows the agent, and the consent page shows that URL next to the name the
  agent chose. Dynamic client registration (RFC 7591) stays off.
- **Deactivated users'** tokens stop working at once.
- **Stored hashed**: tokens are kept as checksums, and the RFC 9700 security
  settings (`COMPLIANT_BCP_RFC9700_*`) are all on.
- **Development**: `dev.py` also accepts the session from `/accounts/login/`,
  so the browsable API works; session requests aren't limited by scopes.

### MCP

Users' agents (Claude and other MCP clients) work with the registry at
`/mcp`: the [Model Context Protocol](https://modelcontextprotocol.io), served by
the official Python SDK (`mcp`) beside Django in the same ASGI application
(`config/asgi.py`, `agents.server.with_mcp`). Stateless Streamable HTTP with
JSON responses: no sessions, so any worker can answer. Connect one in
development with, e.g., `claude mcp add --transport http sharded
http://127.0.0.1:8000/mcp`.

- **Signing in** is the OAuth flow above. A client finds it from the `401`'s
  `resource_metadata` (`/.well-known/oauth-protected-resource/mcp`), registers
  itself (CIMD), and asks for a token with `resource=<origin>/mcp`.
- **The gate** (`agents.gate.TokenGate`) checks every request before the SDK
  sees it:
  - `Host` against `ALLOWED_HOSTS`, and `Origin`, if sent, against this
    origin and `CORS_ALLOWED_ORIGINS` (against DNS rebinding);
  - a token issued **for `/mcp`**: the REST API's tokens, including the web
    app's (which name no resource), are refused, so a token can't be replayed
    from one to the other. Deactivated users and disconnected agents are
    refused like on the API;
  - each `tools/call`'s scope: a missing one is `403 insufficient_scope`
    naming it, so the client can ask the user for more.
- **Tools** (`agents/tools/`) are sync functions over the same services,
  visibility querysets (`visible_to`) and serializers as the REST views, so
  rules live in one place and results have the same JSON shapes. A hidden
  object doesn't exist for a tool either. Errors come back as tool errors the
  agent can act on (`"code: This code is reserved by Kubernetes."`).

  | Scope | Tools |
  |---|---|
  | `registry:read` | `list_applications`, `get_application` (with the decisions the user may see), `list_teams`, `get_team`, `my_review_queue` |
  | `registry:write` | `register_application`, `update_application`, `submit_application`, `withdraw_application`, `add_team_member`, `change_member_role` |
  | `registry:review` | `record_decision` (marked destructive: clients confirm it) |

  Deleting, decommissioning and removing members aren't tools: they can't
  be undone, so people do them in the web app.
- **History** records changes as the user's, with the agent and the tool:
  `{"user": ..., "url": "/mcp", "tool": "register_application", "client":
  "Claude", "client_id": ...}`.
- **Adding a tool**: a function in `agents/tools/<resource>.py` whose
  docstring tells the agent what it does, listed in that module's `TOOLS`
  with its scope and hints (`read_only`, `destructive`, `idempotent`). Test
  it through `tests/agents/client.py` (`call_tool`), which talks HTTP to the
  real app.

### CORS

The web app runs on another origin. `CORS_ALLOWED_ORIGINS` (environment,
comma-separated) lists the origins whose pages may call `/api/`, `/o/` and
`/.well-known/` from a browser. Credentials (cookies) aren't allowed: the
bearer token is the credential.

### Serializers

Reads and writes use **separate serializers** whenever what a client sends
differs from what it gets back, which is true of most writable resources:

| Kind | Name | Purpose |
|---|---|---|
| Output | `<Resource>Serializer` | What clients receive. One per resource; used by every read and as the response of every write |
| Input | `<Resource><Action>Serializer`, e.g. `UserCreateSerializer`, `UserUpdateSerializer` | Exactly the fields one write action accepts, and that action's validation |

- Input serializers list every writable field explicitly
  (`fields = [...]`, never `"__all__"`), so adding a model field never makes
  it writable by accident.
- Validation that only applies to writes (uniqueness, password rules,
  cross-field checks) lives in the input serializer.
- Writes respond with the output shape. Input serializers do this by
  delegating `to_representation()` to the output serializer (below), so DRF's
  standard `create` / `update` actions work unchanged.
- When input and output really are identical (simple read-write resources),
  or the resource is read-only, one `<Resource>Serializer` is enough. Split it
  as soon as they differ.
- Type serializers with their model: `serializers.ModelSerializer[User]`.

```python
# users/serializers/user.py
from typing import Any

from rest_framework import serializers

from users.models import User


class UserSerializer(serializers.ModelSerializer[User]):
    class Meta:
        model = User
        fields = ["id", "username", "email", "date_joined"]


class UserCreateSerializer(serializers.ModelSerializer[User]):
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ["username", "email", "password"]

    def validate_email(self, value: str) -> str:
        try:
            User.objects.get_by_email(value)
        except User.DoesNotExist:
            return value
        raise serializers.ValidationError("A user with this email address already exists.")

    def create(self, validated_data: dict[str, Any]) -> User:
        return User.objects.create_user(**validated_data)

    def to_representation(self, instance: User) -> dict[str, Any]:
        # Respond with the output shape, not the fields that were sent.
        return UserSerializer(instance, context=self.context).data


class UserUpdateSerializer(serializers.ModelSerializer[User]):
    class Meta:
        model = User
        fields = ["email"]

    # validate_email: same uniqueness check as above, excluding self.instance.

    def to_representation(self, instance: User) -> dict[str, Any]:
        return UserSerializer(instance, context=self.context).data
```

### Services

Business logic lives in `<app>/services/<resource>.py`, between serializers
and models: serializers and views call services, services call models.

| Goes in a service | Stays where it is |
|---|---|
| Rules that span several models or apps | Rules about one model: model methods, managers, querysets |
| Multi-step writes that must all succeed or fail together | Input validation and shape: input serializers |
| Side effects: email, external APIs, background jobs | HTTP: permissions, status codes, serializer choice in views |

- Services are plain, fully typed functions named for what they do
  (`place_order`, `cancel_order`), with keyword-only arguments. Make it a
  class only when it really holds state.
- They take and return models and plain values, never a `Request`, a
  serializer or `validated_data` dicts of unknown shape, so management
  commands, admin actions and background jobs can call them too.
- To refuse an operation, raise an error from `core.exceptions`, never a DRF
  exception (IMP5 enforces this). The exception handler set in
  `REST_FRAMEWORK` turns it into a response:

  | Raise | Status | Body |
  |---|---|---|
  | `ServiceError("Out of stock.")` | 400 | `{"detail": "Out of stock."}` |
  | `ServiceError("Must not be empty.", field="items")` | 400 | `{"items": ["Must not be empty."]}`, the same shape as serializer errors |
  | `NotFoundError(...)` | 404 | as above |
  | `ConflictError(...)`, for clashes with current state (already cancelled) | 409 | as above |
  | Django's `django.core.exceptions.PermissionDenied` | 403 | DRF's usual body |

  Add a subclass with its own `status_code` for a new kind of refusal.
  Validation that needs only the request data still belongs in the input
  serializer; raise from a service only what it alone can check.
- Wrap services that write more than once in `transaction.atomic()`. Defer
  side effects that must not happen on rollback with
  `transaction.on_commit()`.
- A serializer's `create()` / `update()` unpacks `validated_data` into the
  service's arguments; a viewset `@action` with no input calls the service
  directly.
- Don't add a service that only forwards to a model method or a manager:
  create the `services/` package when there is real logic to put in it.
- Unit-test services directly in `tests/<app>/services/test_<resource>.py`;
  feature tests still go through the API only.

```python
# orders/services/order.py
from django.db import transaction

from core.exceptions import ConflictError
from orders.models import Order
from users.models import User


def place_order(*, customer: User, items: list[tuple[int, int]]) -> Order:
    """Create an order with its items and reserve their stock."""
    with transaction.atomic():
        order = Order.objects.create(customer=customer)
        ...
        if not in_stock:
            raise ConflictError("Out of stock.", field="items")
    return order


# orders/serializers/order.py
class OrderCreateSerializer(serializers.ModelSerializer[Order]):
    ...

    def create(self, validated_data: dict[str, Any]) -> Order:
        return place_order(
            customer=self.context["request"].user,
            items=validated_data["items"],
        )
```

### Views

- **One view or viewset per resource**, not separate read and write views: a
  URL such as `/api/users/` maps to a single view, which handles both `GET`
  and `POST`.
- The view picks the serializer per action, and documents the request and
  response shapes when they differ:

```python
# users/views/user.py
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import viewsets
from rest_framework.serializers import BaseSerializer

from users.models import User
from users.serializers import UserCreateSerializer, UserSerializer, UserUpdateSerializer


@extend_schema_view(
    create=extend_schema(request=UserCreateSerializer, responses=UserSerializer),
    update=extend_schema(request=UserUpdateSerializer, responses=UserSerializer),
    partial_update=extend_schema(request=UserUpdateSerializer, responses=UserSerializer),
)
class UserViewSet(viewsets.ModelViewSet[User]):
    queryset = User.objects.all()

    def get_serializer_class(self) -> type[BaseSerializer[User]]:
        match self.action:
            case "create":
                return UserCreateSerializer
            case "partial_update" | "update":
                return UserUpdateSerializer
            case _:
                return UserSerializer
```

- Keep business logic out of views. Views handle HTTP: permissions, picking
  the serializer, the status code. Logic belongs in services (see
  "Services"); a custom `@action` that takes no input calls a service
  directly.

### Import rules

`make lint` runs [import-linter](https://import-linter.readthedocs.io/) with
these contracts (in `pyproject.toml`). Each has a number that appears in the
lint output; refer to rules by it (e.g. in reviews: "this breaks IMP1").

| ID | Title | Rule | Why |
|---|---|---|---|
| IMP1 | Layered apps | Within an app, layers import only downwards: `views` -> `serializers` -> `services` -> `models`, never the other way | Keeps HTTP handling, input/output shapes, business logic and data separate, and prevents circular imports |
| IMP2 | Independent core | `core` doesn't import feature apps | `core` is shared by every app; depending on one would tangle them all together |
| IMP3 | No config imports | Apps don't import `config` | Read settings with `from django.conf import settings`, which respects the active settings module |
| IMP4 | No test imports | Production code doesn't import `tests` | Factories and fixtures stay out of the app |
| IMP5 | Framework-free services | `<app>.services` and `core.exceptions` don't import `rest_framework` | Management commands, admin actions and background jobs can call services without the API; see "Services" |

- Check a single rule with `uv run lint-imports --contract IMP1`.
- New rules take the next number. A removed rule's number is never reused,
  so old references stay unambiguous.

- Feature apps may import each other (e.g. a future `orders` app importing
  `users.models`). Prefer Django's string references where they exist:
  `settings.AUTH_USER_MODEL`, `"users.User"`, `include("users.urls")`.
- Modules outside the four layers (`admin.py`, `urls.py`, `apps.py`) aren't
  constrained by the layers rule.
- A broken contract is fixed by moving code to the right layer, not by
  editing the contract.

### Code style

- `make format` before committing; `make lint` must pass. Line length is 100.
- Everything is typed; mypy runs in strict mode. Annotate every function,
  including tests (`-> None`).
- **mypy is the only type checker that counts.** Pyright/basedpyright (the
  default in many editors) doesn't understand Django and reports false errors,
  so `pyproject.toml` turns its type checking off; it still provides
  completion, hover and unresolved-import errors. For type errors in your
  editor, use a mypy integration (e.g. the "Mypy Type Checker" extension in
  VS Code), which reads the same config. Don't add `# pyright: ignore` comments.
- Silence a check only on the exact line, with the specific code and a reason:
  `# type: ignore[misc]  # deliberate`, `# noqa: S105`. Bare `# type: ignore`
  or `# noqa` is not allowed (ruff flags unused ones).
- Datetimes are timezone-aware (`USE_TZ = True`; ruff `DTZ` rules). Use
  `django.utils.timezone.now()`.
- No `print()`; use `logging`.

### Tests

There are two kinds of test, both under `tests/`:

| Kind | Checks | Lives in | Organised by |
|---|---|---|---|
| Unit | One module: a model, serializer, view, admin | `tests/<app>/...` | The source tree |
| Feature | One behaviour a client relies on, end to end through the API | `tests/features/<feature>/` | Feature |

The two complement each other. Unit tests pin down the details of one piece
of code (every validation rule, every constraint). Feature tests describe how
the API behaves from the outside, and keep passing when code moves between
modules.

#### Unit tests

`tests/<app>/` mirrors the source tree. A source file
`<app>/<path>/<module>.py` is tested in `tests/<app>/<path>/test_<module>.py`:

| Source | Tests |
|---|---|
| `users/models/user.py` | `tests/users/models/test_user.py` |
| `users/serializers/user.py` | `tests/users/serializers/test_user.py` |
| `orders/services/order.py` | `tests/orders/services/test_order.py` |
| `core/views/health.py` | `tests/core/views/test_health.py` |
| `users/admin.py` | `tests/users/test_admin.py` |

```
tests/
  conftest.py          # fixtures every app can use
  test_project.py      # project-wide checks (schema builds, DB reachable)
  test_test_quality.py # checks on the tests themselves; see "Test quality"
  features/            # feature tests; see "Feature tests"
  <app>/
    __init__.py        # every test directory needs one (see below)
    conftest.py        # fixtures only this app needs (optional)
    factories.py       # factory-boy factories for this app's models
    test_admin.py
    models/
      __init__.py
      test_<resource>.py
    serializers/ ...
    services/ ...
    views/ ...
```

#### Feature tests

A feature test describes one thing a client can do, or is prevented from
doing, and checks it through the HTTP API only:

```
tests/features/
  __init__.py
  <feature>/                    # e.g. registration, health
    __init__.py
    test_<behaviour>.py
```

- Group by feature, not by app or module. A feature may span several apps.
- Name each test after the behaviour, as a sentence:
  `test_registering_with_an_email_already_taken_in_other_case_is_rejected`.
- Lay the body out as `# Given` (set up state with factories and fixtures),
  `# When` (one API request) and `# Then` (assertions):

  ```python
  def test_monitor_can_check_health_without_logging_in(api_client: APIClient) -> None:
      # Given an uptime monitor with no credentials (api_client)

      # When it checks the health endpoint
      response = api_client.get(reverse("health"))

      # Then the service reports it is up
      assert response.status_code == 200
      assert response.json() == {"status": "ok"}
  ```

- Only go through the API: requests with `api_client` / `auth_client`, URLs
  from `reverse()`. Don't call views, serializers, services or model methods
  directly.
  Factories are fine for the *Given* step. Assert on the response; check the
  database only for outcomes the API doesn't expose.
- Every endpoint gets feature tests for its main success scenario and its
  main failure scenarios (not logged in, not allowed, invalid input). Leave
  the full set of validation edge cases to unit tests.
- Tests under `tests/features/` get the `feature` marker automatically (see
  `tests/conftest.py`): `uv run pytest -m feature` runs only them,
  `-m "not feature"` only unit tests. `make check` runs both, and coverage
  counts them together.
- `features` is a reserved name: no app may be called that, or its unit
  tests would collide with this directory.

#### Shared conventions

- Every directory under `tests/` has an `__init__.py`. Without them, two
  files with the same name (`tests/users/models/test_user.py` and
  `tests/users/views/test_user.py`) clash.

- Tests run against real Postgres, the same container as development.
  `make test` starts it if needed; it is left running afterwards
  (`make db-down` stops it). Running `uv run pytest` directly needs
  `make db-up` first. pytest-django uses its own `test_<POSTGRES_DB>`
  database, so tests never touch development data. The test database is
  kept between runs (`--reuse-db`; migrations still apply). Pass
  `uv run pytest --create-db` to rebuild it.
- Tests use `config.settings.test` (production-like, fast password hashing).
- Shared fixtures in `tests/conftest.py`:

  | Fixture | Gives you |
  |---|---|
  | `api_client` | Unauthenticated DRF `APIClient` |
  | `user` | A saved user |
  | `auth_client` | `APIClient` logged in as `user`, without a token, so scopes don't limit it. Most API tests want this |
  | `token_client` | `token_client("registry:read")`: an `APIClient` sending a real bearer token for `user` with those scopes. For testing authentication and scopes |

  Put a fixture in the lowest `conftest.py` that needs it.
- Build test data with factories, not hand-written `create()` calls. Call
  `Factory.create()` / `Factory.build()`, not `Factory()`: mypy can't type the
  latter.
- Mark database access: `@pytest.mark.django_db` per test, or
  `pytestmark = pytest.mark.django_db` for the whole module.
- Any warning fails the run, and coverage must stay at or above 90%.
- New behaviour comes with tests, including the failure paths (a constraint
  rejecting bad data, an endpoint refusing an unauthenticated request, an
  input serializer rejecting a field it doesn't accept). A new or changed
  endpoint needs feature tests; add unit tests for the logic behind it
  (validation, permissions, querysets), not a copy of a feature test.

#### Test quality

Coverage says which code ran, not whether any test would notice if it were
wrong. These rules keep out tests that pass without proving anything. The
first four are enforced by `make check`; the rest are for code review.

**1. Every test can fail: mutation testing (`make mutate`).**
[mutmut](https://mutmut.readthedocs.io/) copies the app code into `mutants/`
(git-ignored), makes small changes to it ("mutants": `>` becomes `>=`, a
string changes, a line is dropped) and runs the tests against each. A mutant
the tests don't notice has *survived*, and `make mutate` fails. Fix it by
adding or sharpening a test:

```sh
uv run mutmut results               # list survivors
uv run mutmut show <mutant name>    # the change the tests missed
uv run mutmut browse                # interactive view
```

- Mutmut reruns only mutants whose code or tests changed since the last run.
- It covers the apps listed in `source_paths` under `[tool.mutmut]`;
  migrations aren't mutated. It copies `config/`, `manage.py` and `.env` next
  to the copies, so tests run with the same settings and database.
- A change that genuinely makes no difference (an *equivalent mutant*) is
  exempted on its line with a reason: `# pragma: no mutate  # why`.

**2. Every changed line is tested (`make coverage-diff`).** The 90% overall
threshold lets new code go untested while old code makes up the numbers.
`diff-cover` checks the lines changed since `origin/main` (override with
`DIFF_BASE=...`) against the `coverage.xml` written by the last test run, and
requires all of them to be run. Exempt a line only with a reason:
`# pragma: no cover  # why`.

**3. Tests pass in any order.** pytest-randomly shuffles the order on every
run and prints the seed at the top. A test that fails only in some orders
depends on state left by another; reproduce it with
`uv run pytest -p randomly --randomly-seed=<seed>`. `make test-parallel`
catches shared state too.

**4. No logic in tests, and every test checks something.**
`tests/test_test_quality.py` reads every test function and fails if one
contains `if`, `for`, `while`, `try` or `match`, or has no `assert`,
`pytest.raises` or `pytest.warns`. Logic in a test can hide the case that
fails; write variations as `@pytest.mark.parametrize` cases instead. Helper
functions outside tests are not checked.

**5. Don't test the framework.** No tests that a field has
`max_length=254`, that DRF answers an undefined method with 405, or that a
factory builds an object. Test our decisions: constraints, managers,
permissions, how serializers validate and what endpoints return.

**6. Assert the outcome, exactly.**

- A successful response is checked by its body too, not just
  `status_code == 200`.
- Check the actual value, not `is not None` or truthiness.
- Errors by type *and* message: `pytest.raises(ValueError, match="...")`.
- Validation errors by field and message:
  `response.json() == {"email": ["..."]}`.

**7. Test database constraints against the database.** Write the bad row
directly (`User.objects.create(...)`, or a factory), bypassing
`full_clean()`, forms and serializers, and match the constraint's name:
`pytest.raises(IntegrityError, match="users_user_email_not_empty")`. A test
that goes through validation only proves validation works, and R7 says that
isn't enough.

**8. Every endpoint has tests for its failure cases.** For each one that
applies: not logged in (401/403), not allowed (403), invalid input (400,
with the field error), not found (404). Public endpoints
(`AllowAny`) are exempt from the first two.

---

## Not decided yet

Don't introduce these without agreeing on them first:

- **Production server and deployment** (static files, Dockerfile). It must
  be an ASGI server (e.g. uvicorn) serving `config.asgi:application`: the MCP
  endpoint isn't in the WSGI application.
- **Single sign-on** (an identity provider in front of `/accounts/login/`).
- **Machine clients** (CI, bots): client credentials and machine users.
- **Login by email** instead of username.
