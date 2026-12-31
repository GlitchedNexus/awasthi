# Rai changelog

## Unreleased

## 0.3.0 — 2026-12-31

### Upgrading from 0.2.0

- Existing component imports and props stay the same. All 82 component families are now Established.
- `WaterfallChart` now throws a `RangeError` if the net change overflows, even when each running balance is finite. If your data approaches JavaScript’s numeric limits, rescale values before charting.

### Added

- Copy any of the six patterns or five template stories from Storybook’s **Code** panel into a React 19 project. Each example includes public Rai imports, its starting screen, sample data and required styles.
- A standalone Rai archive lets you install the package from a local `.tgz` file. The release workflow checks the archive in Next.js and compares its integrity with npm’s publish preview.

### Changed

- AppSwitcher, Calendar, CodeBlock, ContextMenu, DateRangePicker, DonutChart, Histogram, PasswordInput, PinInput, ScatterChart, UserMenu and WaterfallChart moved from Preview to Established.
- The [documentation](docs/README.md) now groups setup, foundations, styling, components and composition by task. Separate [pattern](docs/composition/patterns.md) and [template](docs/composition/templates.md) guides link to live examples and source files.

### Fixed

- Long app names truncate within the available width. Long chart legend and table labels wrap on narrow screens.
- Overflowing code blocks receive keyboard focus for horizontal scrolling.
- Disabling PasswordInput or its FieldRoot conceals the password and disables the visibility toggle. PinInput keeps the first digit visible when Firefox enters a complete code in one composition.
- DateRangePicker respects `triggerProps.disabled`, closes when disabled and prevents applying a draft that includes newly blocked dates.
- Histogram keeps bin boundaries finite across opposite numeric extremes.

### Contributor tooling

- Migrated tooling and integration tests to TypeScript. Added import boundary and public API checks, a local Next.js setup command and [release instructions](docs/contributing/releases.md).
- Updated Vite+ to 1.12.0, pnpm to 12.29.0 and the transitive `ws` dependency to 8.23.4 for security fixes.

## 0.2.0 — 2026-12-30

### Upgrading from 0.1.0

- `styles.css` now includes self-hosted Geist and Geist Mono. Remove the separate `fonts.css` import when using the full bundle. Apps that load their own fonts can use `styles-no-fonts.css`. Modular stylesheets still support a separate `fonts.css` import.
- `NavigationShell` keeps the navigation overlay open after page selection. Use Escape, the close button or the backdrop to dismiss it. `BaseLayout` now accepts `onSidebarDismiss` for a dismissible sidebar.

### Added

- `Text` and `TextProps` provide typography presets and token overrides independently of the HTML element.
- Storybook includes new application registry, workspace and channel setup examples.

### Changed

- Accordion, Avatar, AvatarGroup, Banner, DescriptionList, FilterBar, Kbd, Logo, MultiSelect and Stepper moved from Preview to Established with their existing APIs. Text is also Established.
- The maturity catalog lists TreeList and TreeTable separately. Their package imports stay the same.

### Fixed

- Avatar initials preserve combined characters when `Intl.Segmenter` is available. AvatarGroup overflow counts expand to fit larger numbers.
- Expanding an accordion rotates only its chevron. Banner actions and long MultiSelect options wrap in narrow layouts.

## 0.1.0 — 2026-12-18

### Migration to Rai

Replace `zai` imports with `@glitchednexus/rai` and update local dependencies to point to `rai/`. Rename the CSS layer to `rai` and replace the `zai-` prefix with `rai-` in classes, custom properties, Tailwind utilities and data attributes. The Lattice mark keeps its existing shape.

### Added

- Optional core, forms, layout, overlays, charts and advanced CSS imports. The existing `@glitchednexus/rai/styles.css` includes every group.
- CSS size reports, gzip budgets and pull request comparisons.

- Preview DonutChart, ScatterChart, Histogram and WaterfallChart with keyboard inspection, table views and a responsive analytics dashboard.

- Preview Logo, AppSwitcher, UserMenu and FilterBar.
- Lattice favicon, app icon, pattern tile, Storybook downloads and a reduced-motion-aware Loader variant.
- NavigationShell group disclosures, local DataTable pagination and resizable columns.
- Isolated Next.js App Router check for the packed library and Tailwind v4.

- Preview Accordion, Avatar, AvatarGroup, Banner, CodeBlock, DescriptionList and Kbd with a workspace details pattern.
- DataTable filtering, column visibility and translated selection labels.
- Controlled NavigationShell visibility and customizable navigation labels.
- DateRangePicker locale, direction and translated actions with an Arabic example.
- Local package setup guide for Sharded, workspace screenshots and cross-browser interaction tests.

- Preview Calendar, DateRangePicker, ContextMenu, Stepper, MultiSelect, PasswordInput and PinInput.
- Membership templates for sign-in, profile settings and team management.
- Component maturity catalog, browser interaction checks and compressed size budgets.

### Changed

- Minified the JavaScript package entry while retaining its client directive.

- Adopted Lattice as the Rai mark at the existing `@glitchednexus/rai/logo.svg` export.

- Adjusted the third, fourth and sixth light-mode chart colours to improve contrast and colour separation.
