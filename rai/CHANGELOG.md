# Rai changelog

## Unreleased

### Migration to Rai

Replace `zai` imports with `@glitchednexus/rai` and update local dependencies to point to `rai/`. Rename the CSS layer to `rai` and replace the `zai-` prefix with `rai-` in classes, custom properties, Tailwind utilities and data attributes. The Lattice mark keeps its existing shape.

### Stylesheet imports

`styles.css` now includes self-hosted Geist and Geist Mono. Remove the extra `fonts.css` import when using the full bundle. Apps with their own font loader can switch to `styles-no-fonts.css`. The modular bundles still support a separate `fonts.css` import.

### Added

- Optional core, forms, layout, overlays, charts and advanced CSS imports. The existing `@glitchednexus/rai/styles.css` includes every group.
- CSS size reports, gzip budgets and pull request comparisons.

- Preview DonutChart, ScatterChart, Histogram and WaterfallChart with keyboard inspection, table views and a responsive analytics dashboard.

- Preview AppSwitcher and UserMenu.
- Text, Logo, Kbd, DescriptionList, Avatar and AvatarGroup are now established with their existing APIs. Avatar initials preserve combined characters in environments with Intl.Segmenter. Large overflow counts have room to expand.
- FilterBar is now established with its existing controlled API. No migration is required.
- Lattice favicon, app icon, pattern tile, Storybook downloads and a reduced-motion-aware Loader variant.
- NavigationShell group disclosures, local DataTable pagination and resizable columns.
- Isolated Next.js App Router check for the packed library and Tailwind v4.

- Accordion, Banner, MultiSelect and Stepper are now established with their existing APIs. Only the accordion chevron rotates when expanded. Banner actions and long multi-select options wrap in narrow layouts.
- Preview CodeBlock with a workspace details pattern.
- DataTable filtering, column visibility and translated selection labels.
- Controlled NavigationShell visibility and customizable navigation labels.
- DateRangePicker locale, direction and translated actions with an Arabic example.
- Local package setup guide for Sharded, workspace screenshots and cross-browser interaction tests.

- Preview Calendar, DateRangePicker, ContextMenu, PasswordInput and PinInput.
- Membership templates for sign-in, profile settings and team management.
- Component maturity catalog, browser interaction checks and compressed size budgets.

### Changed

- Minified the JavaScript package entry while retaining its client directive.

- Adopted Lattice as the Rai mark at the existing `@glitchednexus/rai/logo.svg` export.

- Adjusted the third, fourth and sixth light-mode chart colours to improve contrast and colour separation.
