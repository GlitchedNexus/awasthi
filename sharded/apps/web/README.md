# Sharded web app

The browser client for the Sharded API (`apps/server`). Next.js (App Router)
and Tailwind CSS, with [Vite+](https://viteplus.dev) for everything around
them.

| Concern                   | Tool                                                          |
| ------------------------- | ------------------------------------------------------------- |
| Framework                 | Next.js 16 (App Router, Turbopack), React 19                  |
| Design system             | `@glitchednexus/rai` components, fonts and tokens             |
| Styling                   | Tailwind CSS 4 (PostCSS), `cn()` = clsx + tailwind-merge      |
| Node.js and pnpm versions | Vite+ (`vp env`), pinned in `package.json` `devEngines`       |
| Packages                  | pnpm through `vp add` / `vp remove` / `vp install`            |
| Formatting                | Oxfmt (`vp check`), including import and Tailwind class order |
| Linting                   | Oxlint (`vp check`), type-aware, with import boundaries       |
| Type checking             | TypeScript 7 (`vp check`; `next build` also runs `tsc`)       |
| Tests                     | Vitest (`vp test`), jsdom, Testing Library, V8 coverage       |

This file is the reference for how the web app is built and the conventions
to follow. Coding agents: also read [`AGENTS.md`](AGENTS.md), which is the
short list of rules.

---

## Getting started

Requires the Vite+ global CLI (`vp`; see
[viteplus.dev](https://viteplus.dev/guide/)). It downloads the pinned Node.js
and pnpm itself. Run everything from `apps/web` (or use the `web-*` targets in
the `sharded/` `Makefile`).

```sh
vp install        # install dependencies
vp run dev        # http://127.0.0.1:5173
```

For pages that call the API, start the server too (`apps/server` README,
"Getting started"). Its `.env.example` already allows this origin
(`CORS_ALLOWED_ORIGINS=http://127.0.0.1:5173`).

Use `127.0.0.1`, not `localhost`: to a browser they are different origins, and
the server's CORS setting and the OAuth client's redirect URIs name
`127.0.0.1`.

## Commands

| Command                            | What it does                                                      |
| ---------------------------------- | ----------------------------------------------------------------- |
| `vp install`                       | Install dependencies (after pulling, too)                         |
| `vp run dev`                       | Next.js dev server on `http://127.0.0.1:5173`                     |
| `vp run build`                     | Production build (`next build`), including a `tsc` type check     |
| `vp run start`                     | Serve the production build on `http://127.0.0.1:5173`             |
| `vp check --fix`                   | Format, sort imports and Tailwind classes, apply lint fixes       |
| `vp check`                         | Format check, lint and type check; changes nothing. **Must pass** |
| `vp test`                          | Run the tests once                                                |
| `vp test watch`                    | Run tests as files change                                         |
| `vp test run --coverage`           | Tests with a coverage report (`coverage/`)                        |
| `vp add <pkg>` / `vp add -D <pkg>` | Add a dependency / dev dependency                                 |
| `vp env doctor`                    | Diagnose Node.js / pnpm setup problems                            |

From `sharded/`: `make web-install`, `web-dev`, `web-format`, `web-check`
(`vp check` + `vp test`), `web-test`, `web-coverage`, `web-build`,
`web-start`.

**`vp dev`, `vp build` and `vp preview` don't work here.** They are Vite+
built-ins that start plain Vite. This app's `dev`, `build` and `start` are
`package.json` scripts, run with `vp run <name>` (see "Built-in commands vs
scripts" in the Vite+ docs, `node_modules/vite-plus/docs/guide/run.md`).

### CI

`.github/workflows/sharded.yml` (at the root of the git repository) runs on
every pull request to `main` and every push to `main` or `sharded` that
touches `sharded/`. Its **Web** job runs `vp install --frozen-lockfile`,
`vp check`, `vp test` and `vp run build`, so a stale `pnpm-lock.yaml` fails
too. Its **Server** job runs the server's `make check`. Both must pass.

## Project layout

```
apps/web/
  src/
    app/                  # routes (App Router): pages and layouts that compose features
      layout.tsx          # root layout: <html>, global styles, metadata
      page.tsx            # /
    features/             # one folder per domain; each is independent (B2)
      auth/               # signing in: OAuth authorization code + PKCE, the token
      users/              # the signed-in user, connected agents (/api/v1/users/)
      teams/              # teams and members (/api/v1/teams/)
      registry/           # applications (/api/v1/registry/)
      approvals/          # review queue and decisions (/api/v1/approvals/)
        api/              # requests to the API for this feature's resources
        assets/           # images and icons only this feature uses
        components/       # this feature's components
        hooks/            # this feature's hooks
        stores/           # this feature's client state
        types/            # this feature's types
        utils/            # this feature's helpers
    assets/               # shared images and icons
    components/           # shared components (buttons, layout pieces)
    config/               # app-wide configuration (env.ts, once a variable exists)
    hooks/                # shared hooks
    lib/                  # shared integrations (the API client, ...)
    stores/               # shared client state
    testing/              # test setup and helpers; only tests import it
    types/                # shared types
    utils/                # shared pure helpers (cn.ts)
    styles.css            # Tailwind entry and design tokens (@theme)
  public/                 # served as-is at /
  next.config.ts          # Next.js configuration
  postcss.config.mjs      # Tailwind's PostCSS plugin
  vite.config.ts          # Vite+: format, lint, import rules, tests (not the build)
  tsconfig.json           # TypeScript; `@/*` = `src/*`
  pnpm-workspace.yaml     # Vite+ catalog and pnpm settings
```

Features match the server's apps, plus `auth` for signing in. Empty folders
hold a `.gitkeep`; delete it once the folder has a real file.

---

## Conventions

### Dependencies

- Add with `vp add <pkg>` (runtime) or `vp add -D <pkg>` (tooling, tests,
  types). Never run `npm`, `yarn` or `pnpm` directly, and never edit versions
  in `package.json` by hand.
- Commit `package.json` and `pnpm-lock.yaml` together.
- `vite` and `vite-plus` come from the catalog in `pnpm-workspace.yaml`:
  `vite` is an alias for Vite+'s core, and every package that depends on Vite
  gets it. Upgrade both through the catalog.
- Tests import from `vite-plus/test`, which re-exports the Vitest that Vite+
  bundles. Don't add `vitest` itself. `@vitest/*` add-ons (such as
  `@vitest/coverage-v8`) must be the same version as that Vitest:
  `vp toolchain vitest` shows it.
- Vite+ chooses Node.js and pnpm from `devEngines` in `package.json`;
  `runtimeOnFail` and `pmOnFail` in `pnpm-workspace.yaml` stop pnpm from
  managing them too. Change them with `vp env pin`.

### Next.js and Vite+

Next.js builds and serves the app with its own bundler; Vite isn't involved.
`vite.config.ts` configures only the Vite+ tooling: the `fmt` and `lint`
blocks for `vp check`, and the `test` and `resolve` blocks for `vp test`
(`resolve.tsconfigPaths` lets tests resolve `@/` like Next.js does).

- **Generated sections in `AGENTS.md`**: `next dev` and `next build` keep two
  sections at the end of `AGENTS.md` up to date (between
  `<!-- BEGIN:nextjs-... -->` markers), and `vp config` keeps the Vite+ one.
  Commit the changes they make; don't edit inside the markers.
- **Next.js docs** for the installed version are in
  `node_modules/next/dist/docs/`.
- **TypeScript 7** has no JavaScript API, which `next build` normally uses
  for its type check; `experimental.useTypeScriptCli` in `next.config.ts`
  makes it run `tsc` instead. Don't remove it.
- Next.js adds `esModuleInterop` and other required options to
  `tsconfig.json` itself, and writes `next-env.d.ts` (git-ignored). Commit its
  `tsconfig.json` changes after `vp check --fix` has formatted them.

### Routes

- Routes are folders under `src/app` with Next.js's special files: `page.tsx`,
  `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `route.ts`.
- A route composes: it reads params, picks features and lays them out. Logic,
  API calls and components with behaviour live in features. This is also
  where two features meet (B2): a page may render a `teams` list beside a
  `registry` list, and pass data from one to the other through props.
- Special files default-export their component and may export Next.js's
  config values (`metadata`, `generateMetadata`, `viewport`, `revalidate`,
  `dynamic`, ...). Lint allows exactly these names next to the component.
- Group routes without changing URLs with `(group)` folders; keep private
  helpers out of routing with `_folder`.

### Features

A feature is everything one domain of the product needs, in
`src/features/<feature>/`:

| Folder        | Holds                                                           | Example                    |
| ------------- | --------------------------------------------------------------- | -------------------------- |
| `api/`        | requests for this feature's resources, and their response types | `api/get-teams.ts`         |
| `assets/`     | images and icons only this feature uses                         | `assets/empty-state.svg`   |
| `components/` | the feature's components                                        | `components/team-list.tsx` |
| `hooks/`      | the feature's hooks                                             | `hooks/use-team.ts`        |
| `stores/`     | the feature's client state                                      | `stores/team-filter.ts`    |
| `types/`      | types shared within the feature                                 | `types/team.ts`            |
| `utils/`      | pure helpers                                                    | `utils/format-role.ts`     |

- **Adding a feature**: create `src/features/<name>/`. `vite.config.ts` reads
  the folder list, so the feature gets the import rules at once. Nothing else
  to register.
- **Independent**: a feature never imports another feature or `@/app` (B2).
  When two features need the same code, move it to a shared folder; when a
  screen needs both, compose them in a route.
- **Shared only when shared**: code starts in the feature that needs it and
  moves to `src/components`, `src/hooks`, `src/lib` or `src/utils` when a
  second feature needs it, not before.

### Import rules

`vp check` enforces these with Oxlint's `no-restricted-imports`
(`vite.config.ts`, `lint.overrides`):

| ID  | Rule                                                                      | Applies to                                                            |
| --- | ------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| B1  | Shared code is shared: never imports `@/app` or `@/features`              | `src/{assets,components,config,hooks,lib,stores,testing,types,utils}` |
| B2  | Independent features: never import `@/app` or another feature             | `src/features/*`                                                      |
| B3  | No climbing: outside the current folder, import through `@/`, never `../` | everything                                                            |

B3 closes a gap as well as keeping imports readable: the B1 and B2 patterns
match `@/` paths, so a `../../features/...` import would get past them.

So the direction of imports is: `app` → `features` → shared folders. Fix a
violation by moving code, not by editing the rules.

Import from the module that defines a name. Don't add `index.ts` files that
re-export a folder ("barrels"): in Next.js they pull server and client code
into one import, and they hide which module a name really comes from.

### Server and client components

- Every component is a server component unless its file starts with
  `'use client'`. Server components render on the server only and send HTML;
  they can't use state, effects, event handlers or browser APIs.
- Put `'use client'` on the smallest component that needs it (a button with a
  handler, a form), not on a page or layout: everything it imports becomes
  client code too.
- A server component may render a client component and pass it serializable
  props (no functions, class instances or dates as objects).
- The API takes bearer tokens and no cookies, so the Next.js server has no
  token to call it with: data from the API is fetched in the browser, in
  client components (see "API and signing in").

### API and signing in

The server is both the OAuth 2.1 authorization server and the API (its
README, "API authentication" and "CORS"). What that means here:

- **The web app is a public client**: registered in the server's admin
  ("Django OAuth Toolkit → Applications") with the authorization code grant,
  no client secret, and its exact redirect URIs, such as
  `http://127.0.0.1:5173/<callback path>` locally.
- **Signing in**: send the browser to `/o/authorize/` with S256 PKCE (the
  server refuses `plain` and no PKCE), then exchange the code at `/o/token/`.
  Access tokens last 15 minutes; refresh tokens rotate, and reusing one
  revokes the whole family, so refresh exactly once per token.
- **Calling the API**: `Authorization: Bearer <token>` on every request under
  `/api/v1/`. Never put a token in a URL, a cookie or a log.
- **Scopes**: ask for `registry:read` and only add `registry:write` or
  `registry:review` where the user needs them; the consent page shows the
  user what was asked for.
- **Errors**: `401` means the token is missing, expired or revoked (refresh or
  sign in again); `403` with `error="insufficient_scope"` means the token
  lacks a scope; `404` also means "you may not see this". Show each one as
  such, not as a generic failure.
- **Where code goes**: sign-in and the token belong to `features/auth`; the
  client that attaches the token to requests is shared, in `src/lib`; each
  feature's `api/` holds the requests for its own resources.

### Styling

- Rai is the source of truth for shared UI across apps (W15). Import components
  directly from `@glitchednexus/rai`. Compose them with Sharded data and
  behavior in features. For example, the registry supplies team and status
  options to Rai's select controls inside `FilterBar`.
- Use Rai's public props and tokens first. Add reusable controls and variants
  to Rai and consume the released package here. Avoid local copies, wrappers
  that only forward props, and overrides of internal styles.
- Load Rai fonts, styles and Tailwind bindings once in `src/styles.css`.
- Tailwind utility classes in `className`; `src/styles.css` is the only
  stylesheet and holds `@import 'tailwindcss'` and the design tokens.
- Tokens: add colours, fonts and other values the design repeats to
  `@theme` in `src/styles.css` and use them as classes (`bg-brand`). Don't
  repeat arbitrary values (`bg-[#3b82f6]`) across files.
- Conditional or merged classes go through `cn()` (`@/utils/cn`), which also
  lets a later class override an earlier one (`cn('px-2', 'px-4')` is
  `px-4`).
- `vp check --fix` sorts classes in `className`, `cn()`, `clsx()` and
  `cva()` (`fmt.sortTailwindcss`).
- `style={...}` only for values known at runtime (a width from data).

### Environment variables

- Next.js loads `.env`, `.env.local` and `.env.<mode>[.local]`. Keep real
  values in `.env.local` (git-ignored).
- Only variables named `NEXT_PUBLIC_*` reach the browser, and they are inlined
  into the JavaScript at build time: anyone can read them. The app has no
  secrets to keep (it's a public OAuth client), and none belong here.
- Read every variable in one module, `src/config/env.ts`, which checks it is
  set and exports typed values; nothing else reads `process.env`. Add each
  new variable to `.env.example` with a safe example value.

### Code style

- `vp check --fix` before committing; `vp check` must pass. Oxfmt formats
  (single quotes, semicolons) and sorts imports (`@/` imports after packages)
  and `package.json`.
- File names are kebab-case; a file exports the component, hook or function
  it is named after (`team-list.tsx` → `TeamList`). Named exports, except
  Next.js's special files and config files.
- At most 300 lines a file. Split a large component into smaller components,
  not into files by kind.
- Type-only imports use `import type` (lint fixes this).
- Strict equality, braces on every `if`, `const` unless reassigned.
- Promises are awaited or handled (`no-floating-promises`,
  `no-misused-promises`); event handlers that start async work use
  `void doThing()` only when the error is handled inside.
- `console.warn` and `console.error` only; no `console.log` or `debugger`.
- Silence a check only on its line, with a reason:
  `// oxlint-disable-next-line <rule> -- why`,
  `// @ts-expect-error -- why`. Never `@ts-ignore` or a file-wide disable.

### Accessibility

- `jsx-a11y` rules run in `vp check`: images need `alt`, inputs need a label,
  links need a real `href`, and elements with click handlers need keyboard
  handlers (prefer a `<button>`).
- Use the semantic element first: `button` for actions, `a` (Next.js `Link`)
  for navigation, `nav`, `main`, `h1`-`h6` in order.
- Tests find elements by role and accessible name; when they can't, the
  markup is what needs fixing.

### Tests

`vp test` runs [Vitest](https://vitest.dev) with jsdom.
`src/testing/setup-tests.ts` adds the
[jest-dom](https://github.com/testing-library/jest-dom) matchers
(`toBeInTheDocument()`, `toHaveAccessibleName()`, ...).

- **Colocated**: `<module>.test.ts(x)` next to `<module>.ts(x)`. Shared test
  helpers live in `src/testing/`.
- **Imports**: `describe`, `it`, `expect`, `vi` from `vite-plus/test`;
  `render`, `screen` from `@testing-library/react`; interactions with
  `@testing-library/user-event` (`const user = userEvent.setup()`), not
  `fireEvent`.
- **What to test**: what the user sees and can do. Query by role, label or
  text, in that order of preference (`getByRole('button', { name: 'Save' })`);
  never by class name or test id when a role would do. Assert the exact
  outcome: the text shown, the request sent.
- **What gets tests**: every component with behaviour, every hook, and every
  function in `utils/` and `lib/`, failure paths included (empty, loading,
  error, not allowed). Pure layout components need none.
- **Server components**: synchronous ones render in tests like any component.
  Test async server components through the functions they call instead.
- **Enforced by lint** in `*.test.ts(x)`: no `.only` or `.skip`, no duplicate
  titles, every test asserts something, no `if` around tests or `expect`.
  Checked in review: no loops either; use `it.each` for cases.
- Coverage: `vp test run --coverage` reports on all of `src/` (except tests
  and `src/testing/`).

### Editors

- **Zed**: `.zed/settings.json` runs Oxlint and Oxfmt from `vite.config.ts`;
  install the [oxc-zed](https://github.com/oxc-project/oxc-zed) extension.
- **VS Code**: install the recommended extensions (`.vscode/extensions.json`:
  the Vite+ extension pack and Tailwind CSS IntelliSense). `.vscode/settings.json`
  formats on save with Oxfmt, applies Oxlint fixes, and runs npm scripts
  through `vp`.
- An editor's built-in TypeScript may be older than TypeScript 7 and
  disagree in places; `vp check` is the check of record.

## Not decided yet

Don't introduce these without agreeing on them first:

- **Data fetching and caching** in the browser (for example TanStack Query or
  SWR), and how loading and error states are shared.
- **Where tokens are kept** between page loads (memory only, session storage,
  or a Next.js route that holds the refresh token), given that a token in
  JavaScript is exposed to any script on the page.
- **Client state** library for `stores/`, if React state isn't enough.
- **API types** generated from the server's OpenAPI schema
  (`apps/server` `make schema`) instead of written by hand.
- **Mocking the API in tests** (for example MSW) and end-to-end tests
  (Playwright).
- **Coverage thresholds**, like the server's 90%.
- **Git hooks**: `vp staged` before each commit. The git repository holds
  other projects, so hooks would apply to them too. CI already runs the same
  checks (see "CI").
- **Deployment**: where the app runs, its production origin, and the matching
  `CORS_ALLOWED_ORIGINS` and redirect URIs on the server.
