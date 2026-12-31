# Rai contribution rules

Use the [rule registry](docs/contributing/rules.md) to cite or update a rule.

## RAI-001 Package boundaries

Keep library source, config, tests, stories, and dependency management inside `rai/`. The GitHub Actions workflow lives in `.github/workflows/rai.yml`. Consumer apps depend on the built package and import its public exports.

## RAI-002 Component API

Give each component or compound component family a folder under `src/components/`. Keep its implementation, stylesheet, tests, and stories together. Prefer Base UI for interactive primitives. Preserve native semantics, refs, and Base UI state attributes through styled wrappers. Expose supported components and types from `src/index.ts`. Keep app routing, fetching, and business logic in the app.

## RAI-003 Styling and tokens

Use the semantic `--rai-*` values defined in `src/styles/tokens.css`. Map new utility aliases in `src/styles/tailwind.css`. Keep component selectors under `.rai-*` and import each component stylesheet into the `rai` cascade layer in `src/styles/index.css`. Check styles in both color schemes.

## RAI-004 Component accessibility

Give controls accessible names and document required label composition. Preserve visible focus and the keyboard interactions of the underlying pattern. For overlays, confirm initial focus, keyboard dismissal, and focus restoration. Confirm disabled and invalid states where applicable.

## RAI-005 Behavior tests

Add a test for new or changed public behavior and a regression test for a bug fix. Query by role and accessible name where available. Interact through keyboard, pointer, or form submission, and assert user-visible results. Use the built-package smoke checks for changes to exports, declarations, styles, or SSR.

## RAI-006 Catalog

Show the default state and meaningful variants in Storybook with realistic labels. Review the Storybook accessibility panel and check relevant keyboard and theme behavior in the preview when changing component markup or styles.

## RAI-007 Verification

Run `pnpm verify` from `rai/` before requesting review. It checks formatting, linting, types, behavior tests, package consumption, and the Storybook build. Commit `pnpm-lock.yaml` when changing dependencies.

## RAI-008 Documentation

Follow the [documentation conventions](docs/contributing/documentation.md) for README scope, guide placement, public examples and review. Check the [documentation index](docs/README.md) before adding a guide.

## RAI-009 Commit attribution

Preserve the user's configured Git author identity. Follow the [commit attribution policy](CONTRIBUTING.md#commit-attribution) and verify that the final commit message contains no `Co-authored-by:` trailers.

## RAI-010 Source layout

Follow [ARC-001–ARC-011](docs/contributing/architecture.md#follow-dependency-direction) when changing imports or sharing code. Keep family-specific helpers colocated, shared production helpers in `src/internal/` and shared sample data in `src/fixtures/`.
