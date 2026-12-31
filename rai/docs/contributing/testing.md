# Testing

[Rai documentation](../README.md)

Run these commands from `rai/` after [local setup](../../CONTRIBUTING.md#local-setup).

## Next.js package check

The **Rai Next.js integration** CI job runs separately from `pnpm verify` on Ubuntu. It installs Chromium and its system dependencies before running the same package check you can run locally.

Run `pnpm test:next` after installing Playwright Chromium. The check needs a free loopback port and registry access on a cold cache. It runs independently of `pnpm setup:next`.

The [integration script](../../scripts/check-next.ts) copies the app and required configuration from `test/next/` into a **temporary Next.js consumer** outside the repository. It builds Rai, packs it into a tarball and installs it there. The app pins direct dependencies and resolves transitive dependencies at install time. The script removes the temporary project on exit.

The Next.js build type-checks the App Router application against the packed Rai declarations and checks the Tailwind options in `postcss.config.ts`. Playwright and the server checks cover the production server HTML, both packaged fonts, the Tailwind theme, button height, hydration, menus, focus restoration and browser errors.

### Local Next.js consumer

The **local Next.js consumer** is the sample app you edit in `test/next/`. Run `pnpm setup:next` from `rai/` for editor completions and type checking. It packs Rai, installs the app’s dependencies, generates Next.js route types and runs TypeScript. A cold cache requires registry access.

- After changing Rai or the app’s dependencies, rerun `pnpm setup:next`. This refreshes the packaged copy of Rai even when its version stays the same.
- After editing only the app, run `pnpm run check` inside `test/next/`.
- If the app needs a new top-level file, add it to the [integration script’s input list](../../scripts/check-next.ts) so the temporary consumer gets it too.

The local consumer has its own pnpm workspace. Its lockfile, tarball, installed dependencies and generated types stay out of Git.

## Browser checks

The **Rai browser checks** CI job runs Chromium, Firefox and WebKit through Playwright on macOS 15. The separate Ubuntu verification job still checks the package and builds Storybook. Run the following from `rai/` with Python 3 available for the loopback server.

```sh
pnpm exec playwright install chromium --only-shell
pnpm exec playwright install firefox webkit
pnpm build
pnpm build:storybook
pnpm test:browser
```

Chromium copies each pattern and template through Storybook’s Code panel and type-checks the resulting TSX against the declarations from `pnpm build`. Run this check alone with `pnpm test:browser test/browser/examples.spec.ts`.

Rebuild Storybook after source changes. Chromium reads the built catalog and runs axe against the default story of each component or its first example, plus every pattern and template, in both themes. All three engines exercise project creation, account and team changes, calendar selection, context menus, keyboard dismissal and focus restoration. Run just these journeys with `pnpm test:browser --grep @cross-browser`. These scans cover the rendered examples. Continue checking other interaction states and assistive technology manually.

Visual tests compare the dashboard, setup, density, typography settings and workspace details at 390px and 1280px in both themes. The reference images live in `test/browser/snapshots/`. Use macOS on Apple silicon and the pinned browser for comparisons because font rendering varies by platform. For an intentional visual change, inspect the failure diff first, run `pnpm update:snapshots`, review the changed PNGs, then rerun `pnpm test:browser`. CI uploads failures and traces for seven days. Use `pnpm exec playwright show-trace path/to/trace.zip` to inspect a trace.

## Testing a local package

Run [`pnpm release:pack`](releases.md#packing-a-standalone-archive) in `rai/`. From a React 19 app, run `pnpm add /absolute/path/to/archive.tgz` using the printed archive path. The automated Next.js check builds its own temporary archive with the same validation.

## Size budgets

After the package and sample consumer builds, `pnpm verify` runs `pnpm check:size`. Gzip limits are 35 KiB for the JavaScript entry, 228 KiB for consumer JavaScript including dependencies, 16 KiB for the full stylesheet, 15.5 KiB for the font-free stylesheet and 9.75 KiB for core, forms and layout compressed together. The report lists WOFF2 assets separately. Separate downloads can cost more because each file is compressed independently.

Run `pnpm report:css` to inspect individual group budgets, source sizes and repeated declarations. PR summaries compare gzip sizes with the base commit. To compare locally, set `RAI_CSS_BASE` to the previous build’s absolute `dist` path. Review the changes before adjusting limits in `scripts/check-css.ts` or `scripts/check-size.ts`.
