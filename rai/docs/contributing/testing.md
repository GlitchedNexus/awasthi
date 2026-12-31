# Testing

[Rai documentation](../README.md)

Run these commands from `rai/` after [local setup](../../CONTRIBUTING.md#local-setup).

## Next.js package check

The **Rai Next.js integration** CI job runs separately from `pnpm verify` on Ubuntu. It installs Chromium and its system dependencies before running the same package check you can run locally.

Run `pnpm test:next` from `rai/` after installing Playwright Chromium. This separate integration check needs registry access on a cold cache and a free loopback port. It builds the library, packs a tarball, and installs it in a temporary Next.js App Router project outside the repository. The Next.js build type-checks the TSX application against the packed Rai declarations and checks the Tailwind options in `postcss.config.ts`. Playwright and the server checks cover the production server HTML, both packaged fonts, the Tailwind theme, button height, hydration, menus, focus restoration and browser errors. The fixture pins its direct dependencies and resolves transitive dependencies at install time. The script removes the temporary project on exit. Edit the fixture in `test/next`, then rerun the command.

## Browser checks

The **Rai browser checks** CI job runs Chromium, Firefox and WebKit through Playwright on macOS 15. The separate Ubuntu verification job still checks the package and builds Storybook. Run the following from `rai/` with Python 3 available for the loopback server.

```sh
pnpm exec playwright install chromium --only-shell
pnpm exec playwright install firefox webkit
pnpm build:css
pnpm build:storybook
pnpm test:browser
```

Rebuild Storybook after source changes. Chromium reads the built catalog and runs axe against the default story of each component or its first example, plus every pattern and template, in both themes. All three engines exercise project creation, account and team changes, calendar selection, context menus, keyboard dismissal and focus restoration. Run just these journeys with `pnpm test:browser --grep @cross-browser`. These scans cover the rendered examples. Continue checking other interaction states and assistive technology manually.

Visual tests compare the dashboard, setup, density, typography settings and workspace details at 390px and 1280px in both themes. The reference images live in `test/browser/snapshots/`. Use macOS on Apple silicon and the pinned browser for comparisons because font rendering varies by platform. For an intentional visual change, inspect the failure diff first, run `pnpm update:snapshots`, review the changed PNGs, then rerun `pnpm test:browser`. CI uploads failures and traces for seven days. Use `pnpm exec playwright show-trace path/to/trace.zip` to inspect a trace.

## Testing a local package

For a self-contained artifact, run `pnpm build` and then `pnpm pack` in `rai/`. Apps can install the resulting `.tgz` through their package manager and use their own React and React DOM 19 installations.

## Size budgets

After the package and sample consumer builds, `pnpm verify` runs `pnpm check:size`. Gzip limits are 35 KiB for the JavaScript entry, 228 KiB for consumer JavaScript including dependencies, 16 KiB for the full stylesheet, 15.5 KiB for the font-free stylesheet and 9.75 KiB for core, forms and layout compressed together. The report lists WOFF2 assets separately. Separate downloads can cost more because each file is compressed independently.

Run `pnpm report:css` to inspect individual group budgets, source sizes and repeated declarations. PR summaries compare gzip sizes with the base commit. To compare locally, set `RAI_CSS_BASE` to the previous build’s absolute `dist` path. Review the changes before adjusting limits in `scripts/check-css.ts` or `scripts/check-size.ts`.
