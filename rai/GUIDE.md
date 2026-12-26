# Rai design system

Rai takes its name from the Hindi word राय, meaning “opinion.”

`@glitchednexus/rai` is the shared React 19 design system for the Awasthi monorepo. It ships typed React components, compiled component styles, and optional Tailwind v4 theme aliases. Each app manages its own dependencies, framework, and build.

## Public Storybook

[Open Rai Storybook](https://glitchednexus.github.io/awasthi/rai/). The **Project documentation** workflow publishes the verified static build under `/rai/` on the repository Pages site after all three checks pass on `main`. To redeploy, run **Project documentation** from the Actions tab on `main`. Pull requests produce a downloadable preview artifact.

Pages replaces the entire site on each deployment. If another project needs Pages, assemble both directories in the same artifact.

## Develop

From `rai/`, use the Node version in `.node-version` and the pnpm version in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm storybook
pnpm verify
```

Storybook runs on port 6006. Use the theme toolbar to preview light, dark, and system modes. Open **Layout → Navigation Shell → Expanded** for a workspace with a sortable table, row selection, and searchable commands.

The catalog groups stories under **Brand**, **Foundations**, **Layout**, **Components**, **Data Visualization**, **Patterns** and **Templates**. When moving an existing story, keep its original metadata `id` so bookmarked stories and docs keep working.

Group standalone stories by their Storybook section in `src/stories/brand/`, `src/stories/foundations/` or `src/stories/patterns/`. Keep template stories in `src/templates/`. Storybook disables autodocs for both `src/stories/` and `src/templates/` during indexing. Patterns and Templates show live examples only. Brand and Foundations guides provide their own documentation. Component stories in `src/components/` retain autodocs by default, regardless of their sidebar section. The Storybook build checks the generated catalog.

Each component has a folder under `src/components/` for its implementation, styles, and any tests or stories that cover it. The Field examples and tests also cover Input.

| Command                    | Checks or output                                                       |
| -------------------------- | ---------------------------------------------------------------------- |
| `pnpm check`               | Vite+ formatting, lint, and TypeScript checks                          |
| `pnpm exec vp check --fix` | Formatting and lint fixes                                              |
| `pnpm test`                | Component behavior and accessible semantics                            |
| `pnpm build`               | JavaScript, declarations, and CSS in `dist/`                           |
| `pnpm test:package`        | Built-package exports, server rendering, and a Vite consumer build     |
| `pnpm build:css`           | Build the full and modular CSS for browser tests                       |
| `pnpm report:css`          | Rebuild CSS and report raw, gzip and Brotli sizes by bundle and source |
| `pnpm build:storybook`     | Static component catalog in `storybook-static/`                        |

`pnpm verify` runs the same checks as the **Verify Rai** CI job. See [AGENTS.md](AGENTS.md) for the numbered contribution rules.

### Next.js package check

The **Rai Next.js integration** CI job runs separately from `pnpm verify` on Ubuntu. It installs Chromium and its system dependencies before running the same package check you can run locally.

Run `pnpm test:next` from `rai/` after installing Playwright Chromium. This separate integration check needs registry access on a cold cache and a free loopback port. It builds the library, packs a tarball, and installs it in a temporary Next.js App Router project outside the repository. It checks the production server HTML, both packaged fonts, the Tailwind theme, button height, hydration, menus, focus restoration and browser errors. The fixture pins its direct dependencies and resolves transitive dependencies at install time. The script removes the temporary project on exit. Edit the fixture in `test/next`, then rerun the command.

## Size budgets and releases

After the package and sample consumer builds, `pnpm verify` runs `pnpm check:size`. Gzip limits are 35 KiB for the JavaScript entry, 228 KiB for consumer JavaScript including dependencies, 16 KiB for the full stylesheet, 15.5 KiB for the font-free stylesheet and 9.75 KiB for core, forms and layout compressed together. The report lists WOFF2 assets separately. Separate downloads can cost more because each file is compressed independently.

Run `pnpm report:css` to inspect individual group budgets, source sizes and repeated declarations. PR summaries compare gzip sizes with the base commit. To compare locally, set `RAI_CSS_BASE` to the previous build’s absolute `dist` path. Review the changes before adjusting limits in `scripts/check-css.mjs` or `scripts/check-size.mjs`.

Open **Foundations → Maturity → Catalog** to look up component families. Register each family once in `src/maturity.json`. Package tests compare the catalog with the public entry point.

- **Preview** components can change in a minor release. Note changes and migration steps in the changelog.
- **Established** components follow semantic versioning. Document a replacement and deprecate an API before removing it in a major release.

### Promoting a component to Established

- Review the public props, types and defaults against a real usage example. Resolve API changes while the family is in Preview.
- Cover meaningful states and edge cases in Storybook. Check light and dark themes, density settings and narrow layouts with the shared tokens.
- Test user-visible behaviour, including accessible names, keyboard and pointer interaction, focus and relevant disabled or invalid states. Run the relevant browser checks and review accessibility results.
- Document usage and migration steps, move the family from Preview to Established in `src/maturity.json`, update the changelog and run `pnpm verify` to check the package and catalog.

### Preparing a release

Add release notes to **Unreleased** in [CHANGELOG.md](CHANGELOG.md). Run `pnpm release:prepare minor` to preview the next version and dated notes. Use `patch` for fixes or `major` for breaking changes. Append `--write` to update the local package version and move the pending notes under the new heading. Review the diff, run verification and commit both files together. This command leaves publishing and tagging to the maintainer.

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

## Application templates

Open **Templates → Studio → Setup** to name a workspace, choose its density and review it before opening the dashboard. **Templates → Studio → Dashboard** starts directly in a sample studio. Create projects, search by name or owner, filter by status, sort columns and finish or reopen projects. These examples in [src/templates](src/templates) use local React state. Reloading resets the data. Copy the compositions into an app and connect its own routing and persistence.

Under **Templates → Membership**, **Sign In** uses read-only demonstration credentials and the displayed sample code. **Account Settings** lets you save or discard display and notification preferences. **Team Management** lets you add demo members, change roles and remove members. Use the navigation menu to switch views. Changes last until reload. These stories illustrate interface behavior only. They have no authentication service, persistent accounts or access enforcement.

## Sharded quick start

From the repository root, build Rai before adding the local package to the web app. The last two commands change the consuming app and are for the person integrating it.

```sh
(cd rai && pnpm install --frozen-lockfile && pnpm build)
cd sharded/apps/web
vp add @glitchednexus/rai@file:../../../rai
```

Keep the relative dependency and the app lockfile together. Build Rai first in CI too. Rebuild after changing Rai and refresh the app’s local dependency if its installed copy is stale.

In the web app’s global CSS, declare the layer order before imports. Include Tailwind only once.

```css
@layer theme, base, rai, components, utilities;
@import "tailwindcss";
@import "@glitchednexus/rai/styles.css";
@import "@glitchednexus/rai/tailwind.css";
```

Start with **Patterns → Workspace details → Overview** in Storybook. It shows how to combine a dismissible Banner, Avatar and AvatarGroup, a DescriptionList, an Accordion with a JSON CodeBlock, and Kbd labels. Give avatars meaningful names, group members stable IDs and description terms unique names. Match each AccordionTrigger’s `headingLevel` to the page outline. Tab between controls and use Enter or Space to toggle a section. Kbd only displays the key name. Register shortcuts in the app.

Use a Client Component for interactive examples. Keep router state, saved preferences and data fetching in the app. To persist the navigation panel, pass `open` and `onOpenChange` to NavigationShell and store the preference in the app. Use `defaultOpen` for an initial preference only. The `labels` prop accepts `openNavigation`, `closeNavigation` and `main`.

## Choosing CSS imports

Import `@glitchednexus/rai/styles.css` once in React’s `main.tsx` or the Next.js App Router’s `app/layout.tsx`. It includes every component and self-hosted Geist and Geist Mono. Remove any separate `fonts.css` import when using this bundle.

If your app manages fonts, use `@glitchednexus/rai/styles-no-fonts.css` instead. Set `--rai-font-body` and `--rai-font-mono` on the document root in your app CSS. With `next/font`, apply both generated variable classes to `<html>` and reference their variables in these tokens.

For a smaller app, import core and the groups you use. Modular styles leave font loading to you. Add `@glitchednexus/rai/fonts.css` to use Rai’s fonts. A form inside a navigation shell can start with these imports.

```css
@import "@glitchednexus/rai/core.css";
@import "@glitchednexus/rai/forms.css";
@import "@glitchednexus/rai/layout.css";
```

Keep the groups in the order below and load core once. Combining the full stylesheet with individual groups duplicates rules.

| Import                            | Includes                                                                            |
| --------------------------------- | ----------------------------------------------------------------------------------- |
| `@glitchednexus/rai/core.css`     | Required tokens, typography, Text, Button, Checkbox, Input, Icon and Logo           |
| `@glitchednexus/rai/forms.css`    | Fields, pickers, calendars, filters, selection controls and Popover                 |
| `@glitchednexus/rai/layout.css`   | Navigation, grids, cards, badges, avatars and loading states                        |
| `@glitchednexus/rai/overlays.css` | Dialogs, menus, sheets, alerts, tooltips and toasts                                 |
| `@glitchednexus/rai/charts.css`   | Charts, DataTable, Pagination, StatTile, Meter, Sparkline, SegmentedBar and Heatmap |
| `@glitchednexus/rai/advanced.css` | Timeline, DiffView, TreeList, TreeTable and GanttChart                              |
| `@glitchednexus/rai/fonts.css`    | Optional self-hosted Geist and Geist Mono                                           |

For a `BarChart` or `LineChart`, import these two stylesheets.

```css
@import "@glitchednexus/rai/core.css";
@import "@glitchednexus/rai/charts.css";
```

For `TreeTable` or `GanttChart`, add `@glitchednexus/rai/advanced.css` after the two imports above. Both use the table styles in `charts.css`, and `GanttChart` also uses the chart frame.

For `UserMenu`, load `layout.css` for the avatar before `overlays.css`. For `ConfirmDialog` with fields, load `forms.css` before `overlays.css`. The import lists in [src/styles](src/styles/) show the exact contents of each group.

## Use from an app

1. Install and build Rai before installing a sibling app that uses it.
2. Add `@glitchednexus/rai` as a pnpm file dependency. Use the path relative to the app's package directory. After rebuilding Rai, run `pnpm install --force` in the app to refresh the local copy.
3. Import `@glitchednexus/rai/styles.css` or your selected groups once in the app entry point or, for Next.js App Router, in the root layout. Load your app's reset and global styles separately.
4. Import components from `@glitchednexus/rai`. In a Next.js App Router app, pass event handlers and other client-only props from a Client Component.

```tsx
import { Button, FieldDescription, FieldLabel, FieldRoot, Input } from "@glitchednexus/rai";
import "@glitchednexus/rai/styles.css";

export function ProfileForm() {
  return (
    <form>
      <FieldRoot>
        <FieldLabel>Display name</FieldLabel>
        <Input name="displayName" autoComplete="nickname" required />
        <FieldDescription>This name appears on your profile.</FieldDescription>
      </FieldRoot>
      <Button type="submit">Save profile</Button>
    </form>
  );
}
```

For a self-contained artifact, run `pnpm build` and then `pnpm pack` in `rai/`. Apps can install the resulting `.tgz` through their package manager and use their own React and React DOM 19 installations.

## Form controls

Use `FieldRoot` and `FieldLabel` for each text control. `Textarea` accepts native textarea props, including `rows`, `maxLength` and a ref to the textarea. Like `Input`, it supports `onValueChange` and field validation. Pair errors with `FieldError` so the message is available to screen readers.

Use `Switch` for an on/off setting and `RadioGroup` for mutually exclusive choices. Give the group a visible label via `aria-labelledby` or an accessible name via `aria-label`. Give every switch and radio its own label. Use unique IDs when a form appears more than once. Set `name` on the group and provide a distinct `value` for each radio.

```tsx
import { FieldLabel, FieldRoot, Radio, RadioGroup, Switch, Textarea } from "@glitchednexus/rai";

export function ProjectSettings() {
  return (
    <>
      <FieldRoot>
        <FieldLabel>Summary</FieldLabel>
        <Textarea name="summary" rows={3} />
      </FieldRoot>
      <label htmlFor="sync">
        <Switch id="sync" name="sync" /> Sync automatically
      </label>
      <span id="visibility">Project visibility</span>
      <RadioGroup aria-labelledby="visibility" name="visibility" defaultValue="private">
        <label htmlFor="private">
          <Radio id="private" value="private" /> Private
        </label>
        <label htmlFor="team">
          <Radio id="team" value="team" /> Team members
        </label>
      </RadioGroup>
    </>
  );
}
```

### Search, numeric values and toggles

Open **Patterns → Search and filtering → Asset Library** to combine a query with file type filters. **Patterns → Settings → Typography** pairs precise numeric entry and a stepped slider with a live preview.

- Give `SearchInput` a visible `FieldLabel`. It preserves native search semantics and the input ref. Keep filtering, fetching and debouncing in the app.
- Pair `NumberInput` with a `FieldLabel`. Use `min`, `max` and `step` for bounds and increments. `onValueChange` receives a number or `null` when cleared. Use `incrementLabel` and `decrementLabel` to distinguish multiple steppers.
- Give `ToggleGroup` an accessible name and each `ToggleGroupItem` a unique value. Both single and multiple selection use arrays. Single selection permits clearing. Use a radio group for a required form choice. Arrow keys move focus and Space toggles the focused item.
- Give `Slider` a visible `label`. Pass a number for a single handle or an ordered pair for a range. Use `getThumbLabel` to customize handle names. Use `onValueChange` for live updates and `onValueCommitted` for work that should wait until editing ends.

```tsx
import {
  FieldLabel,
  FieldRoot,
  NumberInput,
  SearchInput,
  Slider,
  ToggleGroup,
  ToggleGroupItem,
} from "@glitchednexus/rai";

export function AssetControls() {
  return (
    <>
      <FieldRoot>
        <FieldLabel>Search assets</FieldLabel>
        <SearchInput name="query" placeholder="Title or ID" />
      </FieldRoot>
      <ToggleGroup aria-label="Formats" multiple defaultValue={["svg"]}>
        <ToggleGroupItem value="svg">SVG</ToggleGroupItem>
        <ToggleGroupItem value="png">PNG</ToggleGroupItem>
      </ToggleGroup>
      <FieldRoot>
        <FieldLabel>Copies</FieldLabel>
        <NumberInput name="copies" min={1} max={10} defaultValue={1} />
      </FieldRoot>
      <Slider label="Width (px)" min={100} max={2000} step={100} defaultValue={[400, 1200]} />
    </>
  );
}
```

### Calendar and range selection

`Calendar` uses React DayPicker. Choose `mode="single"`, `"multiple"` or `"range"`. Use local calendar dates, and set `defaultMonth` for a predictable starting view. Pass `disabled` to exclude dates. Give the calendar a name with `aria-label`. Supply `selected` and `onSelect` together for controlled selection.

Pass a calendar locale object to `DateRangePicker` to localize month names and the formatted range. Set `dir="rtl"` for right-to-left content and supply `labels` for `placeholder`, `apply`, `clear` and `cancel`. See **Date Range Picker → Right To Left**.

`DateRangePicker` opens a calendar from a labelled button. Choose the first and last dates, then press **Apply**. **Clear** commits `null`. Escape or **Cancel** discards the draft. Pass `disabledDays` to block dates and ranges across them. Use `value` and `onValueChange` for controlled selections. The consuming app decides how to serialize the dates.

```tsx
import { Calendar, DateRangePicker } from "@glitchednexus/rai";

<>
  <Calendar mode="single" aria-label="Delivery day" disabled={{ dayOfWeek: [0, 6] }} />
  <DateRangePicker label="Report dates" defaultMonth={new Date(2026, 9, 1)} />
</>;
```

### Interactive setup

Open **Patterns → Channel setup → Overview** to try the four controls together. Select channels, review the choices and return to the completed step to edit them.

- Give each `AccordionItem` a stable `value`. Match `headingLevel` on its trigger to the surrounding outline. The root accepts an array of open values, even in single-panel mode. Enable `multiple` to keep several panels open.
- Use a `Banner` for a persistent page message. Danger messages announce urgently. Provide an `action` for the relevant task, and `onDismiss` to show the close button. The parent removes the banner and moves focus to the next useful control. Translate the close button with `dismissLabel`.
- Keep the `MultiSelect` value in the parent to preserve choices when switching steps. Use `value` and `onValueChange` for a controlled selection, or `defaultValue` for an initial one.
- After a step change, focus the new content heading so keyboard users can continue from there. Omit `onStepChange` for a read-only progress indicator.

### Membership and navigation controls

- Use `FieldRoot` and `FieldLabel` around `MultiSelect`, `PasswordInput` and `PinInput`. Use `FieldError` for validation. Give each multi-select option a unique string value. The form receives repeated entries under its `name`.
- `PasswordInput` starts concealed and defaults to `autoComplete="current-password"`. Use `new-password` for a new password. `PinInput` accepts numeric codes by default and preserves leading zeroes. Use `mask` to obscure the characters.
- `Stepper` takes unique step names and a zero-based `current` index. Supplying `onStepChange` makes completed steps buttons. Label the sequence with `aria-label`.
- Compose `ContextMenuRoot`, `ContextMenuTrigger`, `ContextMenuContent` and `ContextMenuItem`. Name the content with `aria-label`. Right-click, long-press or focus the trigger and press Shift + F10. Keep essential actions available outside the context menu too.

```tsx
import { FieldRoot, FieldLabel, MultiSelect, PinInput, Stepper } from "@glitchednexus/rai";

<>
  <Stepper steps={["Profile", "Verify"]} current={1} aria-label="Setup" />
  <FieldRoot>
    <FieldLabel>Verification code</FieldLabel>
    <PinInput name="code" length={6} required />
  </FieldRoot>
  <FieldRoot>
    <FieldLabel>Topics</FieldLabel>
    <MultiSelect name="topics" options={[{ value: "projects", label: "Projects" }]} />
  </FieldRoot>
</>;
```

## Standalone tokens

`pnpm build` generates two framework-independent exports from the palette and semantic declarations. The full `@glitchednexus/rai/styles.css` already includes the same tokens.

- Import `@glitchednexus/rai/tokens.css` for only the CSS custom properties, theme selectors and density overrides. Font files are available separately through `@glitchednexus/rai/fonts.css`.
- Import `@glitchednexus/rai/tokens.json` for a map keyed by theme, density and CSS property name. Each combination includes the full palette and semantic values. References and `light-dark()` are resolved. Lengths and expressions such as `calc()`, `clamp()` and `color-mix()` remain CSS strings.

```js
import tokens from "@glitchednexus/rai/tokens.json" with { type: "json" };

const background = tokens.dark.compact["--rai-color-background"];
const padding = tokens.light.default["--rai-panel-padding"];
```

## Theme

[`src/styles/tokens.css`](src/styles/tokens.css) holds the shared identity. Each color token picks a step of the color scales for light mode first and dark mode second. Edit values here to update every app. The same file holds the chart colors, typography, spacing, corner radii, elevation, and overlay levels. [`src/styles/tailwind.css`](src/styles/tailwind.css) maps these tokens to Tailwind utility names.

The color scales live in [`scripts/palette.mjs`](scripts/palette.mjs), and `pnpm palette` writes them to `src/styles/palette.css`. Use a token in components, and a scale step only when no token fits. `pnpm check:colors`, part of `pnpm verify`, checks text and graphic contrast in both modes and the chart series order for color-blind readers. It fails the build on any problem. The **Foundations / Color** story shows every scale and token.

Set `data-rai-theme="light"` or `data-rai-theme="dark"` on the document's `<html>` element to select a scheme for the app and its portalled dialogs and menus. Leave the attribute absent to follow the system preference. In an SSR app with a saved preference, set the attribute in the initial markup.

Apps using Tailwind v4 can add this to their Tailwind input CSS and keep the usual compiled stylesheet import in the app entry point.

```css
@import "tailwindcss";
@import "@glitchednexus/rai/tailwind.css";
```

This adds utilities such as `bg-rai-surface`, `text-rai-text`, `border-rai-border`, and `rounded-rai-control`. Apps that need a theme adjustment can override a `--rai-*` variable in app CSS loaded after `@glitchednexus/rai/styles.css`.

## Text

`Text` defaults to a span with body styling. Choose the HTML element with `as` and the appearance with `variant`. For example, use the same heading preset at different levels in the document outline.

```tsx
import { Stack, Text } from "@glitchednexus/rai";

export function ProjectSummary() {
  return (
    <Stack gap={2}>
      <Text as="h2" variant="heading">
        Project access
      </Text>
      <Text as="p">Only team members can see this project.</Text>
      <Text as="code" variant="code" size="sm">
        PRJ-042
      </Text>
      <Text variant="caption" tone="success" weight="medium">
        Access granted
      </Text>
    </Stack>
  );
}
```

The presets are `display`, `heading`, `body`, `label`, `caption` and `code`. Override any preset with `size` (xs, sm, md, lg, display), `weight` (light, regular, medium), `font` (body, mono) or `tone` (default, muted, info, success, warning, danger, inherit). Use `as="label"` with `htmlFor` for a form label. The styles ship in `core.css`.

## Workspace details

Open **Description List → Workspace** in Storybook for a narrow layout combining text, a decorative logo, people and a keyboard shortcut.

- Give each `DescriptionList` item a unique `term` and a `description` containing text or React content. Use `stacked` to put each value below its term.
- Use one `Kbd` per key, such as `<Kbd>Ctrl</Kbd> + <Kbd>K</Kbd>`. The app handles keyboard events.
- Give `Avatar` a meaningful `name`. It falls back to first and last initials when `src` is absent or fails. Provide `initials` to override the abbreviation. Use `aria-hidden="true"` beside a visible copy of the same name.
- Give `AvatarGroup` an accessible label and each member a stable `id`. The default limit is five visible members. The extra tile shows the remaining count and exposes their names to assistive technology. Set `limit={0}` for the count alone.

## Logo

[Lattice](src/brand/rai.svg) is Rai’s text-free mark. Its interwoven bars follow the 4px spacing grid. Import `@glitchednexus/rai/logo.svg` through an SVG asset loader. Keep its square proportions and transparent background. Use `alt="Rai"` when the mark stands alone and `alt=""` beside the visible name.

Keep one bar width of clear space on each side and render the mark at 16px or larger. The standalone SVG uses ink (`#151513`). The React `Logo` inherits the surrounding text color. Pass a label when the mark stands alone and omit it beside a visible name.

```tsx
import { Logo, Loader } from "@glitchednexus/rai";

export function LoadingWorkspace() {
  return <Loader variant="lattice" label="Loading workspace" />;
}

export function HomeLink() {
  return (
    <a href="/">
      <Logo label="Rai home" size={32} />
    </a>
  );
}
```

Download the SVGs under **Brand → Identity → Overview** or resolve them with your asset loader. Use `@glitchednexus/rai/favicon.svg` for a tab icon that follows the system theme, `@glitchednexus/rai/app-icon.svg` for a padded square tile, and `@glitchednexus/rai/pattern.svg` as a repeating light-surface background. Keep the primary mark neutral. Use the ultramarine, berry and jade tokens for expressive applications. Edit `src/brand/lattice.json` and run `pnpm brand` to regenerate the four files. Verification checks that they stay in sync.

## Design guide

Open **Foundations → Design guide → Overview** in Storybook. Switch between light, dark and system in the toolbar.

1. **Colour.** Use the surface and text tokens for working areas. Use berry, ultramarine and jade for expressive areas. Keep dense work areas neutral. Pair danger colours with a descriptive label or error message.
2. **Type.** The default stylesheet loads self-hosted Geist and Geist Mono. Use 14px for controls, 16px for body copy and 18px for dialog titles at the default root size. Use mono for identifiers, timestamps, counts and statuses. Page titles scale from 32px to 40px. Use Light (300) for body text, Regular (400) for inputs, table values and metadata, and Medium (500) for headings, navigation, buttons and labels. The matching utilities are `font-rai-light`, `font-rai-regular` and `font-rai-medium`. The Tailwind alias is `font-rai-mono`.
3. **Geometry.** Use 4px, 8px, 12px and 16px spacing for compact layouts. Use `--rai-color-divider` for structural rules and `--rai-color-border` for control boundaries. Use 32px controls for compact toolbars, 40px by default and 48px for large actions. Use square corners across controls and panels, with underlined fields and softly elevated overlays. Set display headings in tightly spaced uppercase and keep body text in sentence case.
4. **Interaction.** Input, Textarea and Select indicate focus with a thicker underline. Buttons, tabs, checkboxes, radios and switches use an offset keyboard focus ring. Pair invalid fields with FieldError. Use short colour transitions and respect the system motion preference.
5. **Loading.** Loader uses dots by default. Use `variant="lattice"` for branded loading. Both variants respect reduced motion. Give it a task-specific accessible label. Use a progress bar when the completion fraction is known. Under reduced motion the dots stay static.

```tsx
import { Loader } from "@glitchednexus/rai";

<Loader label="Loading workspace" />;
```

## Workspace controls

- **AppSwitcher** takes an `apps` array of unique IDs and labels. Pass the current app ID as `value`. Route or update state in `onValueChange`. Mark unavailable entries with `disabled`. The current item has a check mark.
- **UserMenu** takes a display `name` and optional avatar `src`. Supply `MenuItem` and `MenuSeparator` children. The app owns account actions. Use the `label` prop to translate either menu trigger.
- **FilterBar** takes a search `label`, controlled `query` and `onQueryChange`. Put extra filters in its children. Supply `onReset` to show the reset action. It clears the query, calls your handler to reset the other filters, then focuses search.

### FilterBar in a registry

Use a distinct `label` for each search region. Give each additional control its own accessible name. Keep filtering and result announcements in the parent. Omit `onReset` for search alone, or pass it only while a filter is active. The reset button never submits an enclosing form.

```tsx
<FilterBar
  label="Search applications"
  query={query}
  onQueryChange={setQuery}
  resetLabel="Clear filters"
  onReset={query || status ? () => setStatus("") : undefined}
>
  <SelectRoot value={status} onValueChange={(value) => setStatus(value ?? "")}>
    <SelectTrigger aria-label="Status" placeholder="All statuses" />
    <SelectContent>
      <SelectItem value="">All statuses</SelectItem>
      <SelectItem value="Live">Live</SelectItem>
      <SelectItem value="Draft">Draft</SelectItem>
    </SelectContent>
  </SelectRoot>
</FilterBar>
```

See **Filter Bar → Application Registry** for a controlled status selector and an empty result state.

## Navigation

Give adjacent pages the same `group` label for a collapsible section. Groups start expanded. Use `collapsedGroups` and `onCollapsedGroupsChange` to store preferences in the app. Collapsing a group keeps its active page mounted. See **Navigation Shell → Grouped**.

Use `NavigationShell` for a full-height app with a hamburger menu, logo and page-specific header tabs. Give every page a unique ID and every tab a unique ID within its page. Pass a React element as `pageLayout` on a standalone page or on each tab.

```tsx
import { NavigationShell } from "@glitchednexus/rai";

export function Workspace() {
  return (
    <NavigationShell
      logo="RAI"
      pages={[
        {
          id: "projects",
          label: "Projects",
          tabs: [
            { id: "active", label: "Active", pageLayout: <ActiveProjects /> },
            { id: "archive", label: "Archive", pageLayout: <Archive /> },
          ],
        },
        { id: "settings", label: "Settings", pageLayout: <Settings /> },
      ]}
    />
  );
}
```

Page `h1` elements in `NavigationShell` and `BaseLayout` use the design guide’s responsive uppercase heading style. Use `rai-display` for the same treatment elsewhere, `rai-description` for muted supporting copy and `rai-metadata` for compact monospace details.

The shell starts with the first page and tab selected. Set `defaultOpen` to start expanded. The sidebar opens below the header without changing the page width. It covers the full page area up to 48rem. Selecting a page keeps the drawer open on desktop and mobile. Use the close button, click outside the drawer or press Escape to dismiss it. Escape and clicks on the page backdrop return focus to the toggle. The slide respects reduced motion.

To connect a router, supply `pageId` and `tabId` from the route and update the route through `onPageChange` and `onTabChange`. Clear the tab ID when switching pages. The app owns URL and history management.

For custom navigation, use `BaseLayout` directly with `header`, `pageLayout` and an optional `sidebar`. Control it with `sidebarOpen` and use `sidebarId` to associate your toggle. Pass `onSidebarDismiss` to handle clicks on the page backdrop and make the page inert while open. With a custom header, handle Escape and focus restoration in your app. The layout supplies the header and main landmarks. Give the app root zero outer margin for an edge-to-edge layout.

## Workspace components

Use one `PageHeader` per page. It renders an `h1` and accepts a description, actions and breadcrumb content. Supply links and an `aria-current="page"` label inside the built-in breadcrumb navigation. Keep routing in the app. Give every action a visible label or an accessible name.

```tsx
import { Badge, Button, CommandMenu, DataTable, EmptyState, PageHeader } from "@glitchednexus/rai";
import { useState } from "react";

type Project = { id: string; name: string; complete: boolean };

export function Projects({ rows, create }: { rows: Project[]; create: () => void }) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  return (
    <>
      <PageHeader
        title="Projects"
        description={<span className="rai-metadata">{selectedIds.length} selected</span>}
        actions={
          <CommandMenu
            commands={[
              { id: "create", label: "New project", onSelect: create },
              {
                id: "clear",
                label: "Clear selection",
                disabled: !selectedIds.length,
                onSelect: () => setSelectedIds([]),
              },
            ]}
          />
        }
      />
      <DataTable
        caption="Projects"
        rows={rows}
        getRowId={(row) => row.id}
        selection={{ selectedIds, onChange: setSelectedIds, getRowLabel: (row) => row.name }}
        columns={[
          {
            id: "project",
            header: "Project",
            cell: (row) => row.name,
            compare: (a, b) => a.name.localeCompare(b.name),
          },
          {
            id: "status",
            header: "Status",
            cell: (row) =>
              row.complete ? <Badge tone="success">Complete</Badge> : <Badge>Active</Badge>,
          },
          { id: "id", header: "ID", cell: (row) => row.id, metadata: true },
        ]}
        empty={
          <EmptyState
            title="No projects yet"
            actions={<Button onClick={create}>New project</Button>}
          />
        }
      />
    </>
  );
}
```

- **DataTable** uses a visually hidden caption for its accessible name. Supply stable, unique row and column IDs. A column with `compare` cycles through ascending, descending and original order. Omit `selection` for a read-only table. For selectable rows, supply a distinct `getRowLabel` for each checkbox. Use `filterRow` to filter before sorting and `hiddenColumnIds` to hide optional columns. Keep at least one data column visible. Select all affects only enabled rows on the visible page and preserves other selections. Translate checkboxes with `selection.selectAllLabel` and `selection.selectRowLabel`. The app owns pagination and selection state.
- **Local pagination** runs after filtering and sorting. Pass `pagination={{ page, pageSize: 25, onPageChange: setPage }}`. Page numbers start at one. Reset the page to one when changing filters. The table clamps the rendered page to the available range. For server-side data, keep using a standalone Pagination with the rows for that page.
- **Column resizing** is opt-in per column. Pass `resize: { width, onWidthChange: setWidth }` and keep at least one other column flexible. The width is a pixel preference subject to table content. Drag the separator or use Left and Right for 8px steps. Home and End select the 80px and 960px limits. See **Data Table → Paged**.
- **CommandMenu** opens with its trigger, ⌘K or Ctrl+K. Type to filter, use the arrow keys to highlight an item and press Enter to run it. Escape dismisses the dialog. Give each command a unique ID and descriptive label. Use `shortcut={false}` for additional menus or when the app handles the shortcut.
- **Badge** uses short text with a neutral, info, success or danger tone. Always include the status in words.
- **EmptyState** renders an `h2` with optional `description` and `actions`. Explain why the view is empty and offer a useful next action when available.

## Progress, copying and notifications

Open **Components → Progress → Report Export** in Storybook for a simulated export that uses all four components. The demo runs locally and uses an example URL.

- **Progress** displays a segmented bar and a formatted percentage. Supply a task-specific `label` and a numeric `value` from 0 to 100, or set `min` and `max` for a different range. Pass `value={null}` while the total is unknown. The indeterminate segment stays still with reduced motion.
- **Tooltip** adds a short, noninteractive description on focus or hover. Wrap one focusable element that forwards its ref and event props. Keep an accessible name on the trigger itself. Escape hides the hint. Use `TooltipProvider` to coordinate delays across nearby triggers.
- **CopyButton** copies its `text` on activation and announces success or failure. The browser must allow clipboard writes. Keep the value visible for manual copying in restricted contexts.
- **ToastProvider** renders notifications for its descendants. Mount one near the app root and call `useToastManager()` in a child. Give each notification a concise `title`. Use `timeout: 0` for persistent messages and `actionProps` for an optional action such as Undo. F6 focuses notifications, Tab reaches a toast and Escape dismisses the focused toast. Keep critical errors visible alongside the affected control.

```tsx
import {
  Button,
  CopyButton,
  Progress,
  ToastProvider,
  Tooltip,
  useToastManager,
} from "@glitchednexus/rai";

function Report() {
  const { add } = useToastManager();
  return (
    <>
      <Progress label="Project report" value={100} />
      <code>RPT-042</code>
      <Tooltip content="Copy the report ID to your clipboard">
        <CopyButton label="Copy ID" text="RPT-042" />
      </Tooltip>
      <Button onClick={() => add({ title: "Report ready", type: "success" })}>Show status</Button>
    </>
  );
}

export function Reports() {
  return (
    <ToastProvider>
      <Report />
    </ToastProvider>
  );
}
```

## Charts and figures

Open **Patterns → Analytics → Overview** for a responsive engineering dashboard and **Data Visualization → Chart → Dashboard Layout** for the original examples. Every chart is built on its own SVG with d3 scales and uses the chart colors from `tokens.css`.

```tsx
import { BarChart, LineChart, StatTile } from "@glitchednexus/rai";

type Week = { week: string; production: number; staging: number };

export function Deployments({ weeks }: { weeks: Week[] }) {
  return (
    <BarChart
      title="Deployments by environment"
      data={weeks}
      category={(row) => row.week}
      categoryLabel="Week"
      series={[
        { id: "production", label: "Production", value: (row) => row.production },
        { id: "staging", label: "Staging", value: (row) => row.staging },
      ]}
      stacked
    />
  );
}
```

### Choosing a chart

| Question                                 | Component        | Data contract                                                                                                                                                 |
| ---------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What fraction belongs to each category?  | `DonutChart`     | Provide `category` and `value`. Use up to eight finite, nonnegative values. A zero total shows the empty state.                                               |
| How do two measurements relate?          | `ScatterChart`   | Provide `category`, `x`, `y`, `xLabel` and `yLabel`. Incomplete and nonfinite pairs are skipped. Arrow keys follow input order, including overlapping points. |
| Where do observations cluster?           | `Histogram`      | Pass numeric samples and an optional integer `bins` from 1 to 100. The default is 10. Nonfinite samples are skipped. Equal samples produce one bin.           |
| Which changes explain the final balance? | `WaterfallChart` | Pass `category`, signed `change` and an optional `initial`. The final row gives the net change and ending balance.                                            |

```tsx
import { Histogram, ScatterChart } from "@glitchednexus/rai";

export function Builds({ runs }: { runs: { id: string; files: number; seconds: number }[] }) {
  return (
    <>
      <Histogram
        title="Build duration"
        description="Seconds per build"
        data={runs.map((run) => run.seconds)}
        bins={8}
        countLabel="Builds"
      />
      <ScatterChart
        title="Build duration by change size"
        data={runs}
        category={(run) => run.id}
        x={(run) => run.files}
        y={(run) => run.seconds}
        xLabel="Files changed"
        yLabel="Duration (s)"
      />
    </>
  );
}
```

Histogram bins have equal widths. Each range includes its lower edge. Only the final range includes its upper edge. The table and tooltip use interval notation, so `[2, 4)` includes 2 and excludes 4.

Use `headingLevel={2}` directly under a page title. Pass `locale` for numeric formatting, `labels.keyboardHint` and `labels.tableView` for translated controls, and `texture` for hatched marks. Set `defaultView="table"` to start with the data.

- **Interactive charts** render inside a `ChartFrame` with a heading and a table toggle that exposes the same data as a sortable `DataTable`. The plot takes one tab stop. Arrow keys move between points, Home and End jump to the ends, and a live region reads each point's values. Hover shows the same values in a tooltip.
- **Series colors** follow `--rai-chart-1` to `--rai-chart-8` in array order, an order that keeps neighbors distinguishable for color-blind readers. Pin `color` on each series when filters can remove some, so the rest keep their colors. A ninth series is an error: fold the rest into one series with `color: "other"`.
- **BarChart** draws columns by default, or bars with `orientation="horizontal"`, side by side or `stacked`. `showValues` prints each bar's value, or each stack's total. `references` adds dashed target or limit lines with their name and number.
- **LineChart** takes dates, numbers or strings on its x axis. Null values leave a gap. `area` washes the area under each line, and `area="stacked"` stacks the series. Set `locale` and `timeZone` for stable server rendering.
- **Heatmap** shades a grid in seven steps of one hue, or with `scale="diverging"` from red through gray to blue around a `midpoint`.
- **StatTile** shows a label, a value that turns compact from 10,000, an optional signed `delta` colored by whether its direction is good, and an optional `Sparkline` trend. Use `size="hero"` for the one figure a view leads with.
- **Meter** shows a measurement within a range. `warningAt` and `criticalAt` change the fill and add an icon and a word, which screen readers also hear.
- **SegmentedBar** splits one whole into parts. The thin bar prints its numbers in the legend; the tall bar prints each share inside its part where it fits.
- Pass `texture` to hatch fills for print or for readers who need more than color. Hatching also turns on in forced-colors mode. Pass `refreshing` to dim a chart while new data loads, so the layout holds still.

## Trees

`TreeList` shows nested items in one column, such as a file browser or a section list. `TreeTable` shows them in a table with columns. Both read your data through accessors, so the items keep their own shape, and both leave moving or fetching data to the app.

```tsx
import { TreeTable, type TreeMove, type TreeTableColumn } from "@glitchednexus/rai";

type Node = { id: string; name: string; owner: string; children?: Node[] };

const columns: TreeTableColumn<Node>[] = [
  { id: "name", header: "Name", cell: (node) => node.name },
  { id: "owner", header: "Owner", cell: (node) => node.owner },
];

export function Folders({ nodes, onMove }: { nodes: Node[]; onMove: (move: TreeMove) => void }) {
  return (
    <TreeTable
      caption="Folders"
      columns={columns}
      items={nodes}
      getItemId={(node) => node.id}
      getItemLabel={(node) => node.name}
      getChildren={(node) => node.children}
      selectionMode="multiple"
      onMove={onMove}
    />
  );
}
```

- **Names.** Give `TreeList` an `aria-label` and `TreeTable` a `caption`. `getItemLabel` returns the plain text used for type-ahead and announcements.
- **Keyboard.** The tree is one tab stop. Up and Down move between rows, Right opens a branch or enters it, Left closes it or goes to the parent, Home and End jump to the ends, `*` opens every branch beside the focused one, and typing jumps to a matching name. Enter calls `onItemAction`; Space selects.
- **Selection.** `selectionMode="single"` marks one row as selected. `"multiple"` adds a checkbox to each row: checking a branch checks everything loaded inside it, and a branch with only some of its contents checked shows a dash. Control it with `selectedIds` and `onSelectionChange`, and open branches with `expandedIds` and `onExpandedChange`.
- **Loading on open.** Return `true` from `hasChildren` for a branch whose children haven't been fetched. When it opens, the tree calls `onLoadChildren(item)` and shows a loading row until the promise settles. The app adds the children to its data. A failed load shows an error row that retries on Enter or click. `labels` changes this text.
- **Reordering.** Pass `onMove` to show a drag grip on each row. Drop on the top or bottom quarter of a row to place an item before or after it, or on the middle to put it inside; a closed branch opens if you hover over it. Keyboard users press Alt with Up or Down to move among siblings, Alt+Right to move into the item above, and Alt+Left to move out of the parent. Each move is announced. An item can never move into its own contents, and `canMove(item, target)` refuses others.
- **TreeTable** also takes `rowHeight` for one-line rows, `stickyColumns` to keep leading columns in view while scrolling sideways, and `onActiveRowChange`, which reports the row under focus or the pointer.

## Gantt chart

`GanttChart` shows a schedule: the same nested, collapsible rows as `TreeTable` on the left, with each task's bar on a timeline to the right. It is read-only.

```tsx
import { GanttChart } from "@glitchednexus/rai";

type Task = {
  id: string;
  name: string;
  start?: Date;
  end?: Date;
  done?: number;
  after?: string[];
  children?: Task[];
};

export function Plan({ tasks, today }: { tasks: Task[]; today: Date }) {
  return (
    <GanttChart
      title="Website relaunch"
      items={tasks}
      getItemId={(task) => task.id}
      getItemLabel={(task) => task.name}
      getChildren={(task) => task.children}
      start={(task) => task.start}
      end={(task) => task.end}
      progress={(task) => task.done}
      dependencies={(task) => task.after}
      today={today}
      zoom="week"
    />
  );
}
```

- **Rows.** Name, start and end columns stay in place while the timeline scrolls sideways, and the header stays in place while the rows scroll under `maxHeight`. Every group starts open. The rows take the tree keyboard: arrows move and open or close groups, and Enter calls `onItemAction`. Screen readers read each task's dates, duration, progress and dependencies from its row.
- **Dates.** `start` and `end` return dates. A group may return null to span its tasks. Dates without a time of day count as whole days, so a task from Monday to Friday fills five days. Set `locale` and `timeZone`, and pass `today` rather than letting the chart read the clock, so server and browser render the same chart.
- **Marks.** A task is a bar whose finished share, from `progress`, is filled in. A group is a thin dark bar across its tasks. `milestone` draws a diamond on the start date. `dependencies` lists the ids that must finish first, drawn as arrows while both rows are shown. `color` picks a chart color, which `legend` explains.
- **Zoom.** `zoom` is `"day"`, `"week"`, `"month"` or `"quarter"`. Day zoom shades weekends.
- **Details.** Hovering or focusing a row shows its dates, duration, progress and dependencies in a tooltip, and focus scrolls the bar into view.
- **Surface.** Sticky columns and the header paint `--rai-tree-surface`, which defaults to the page background. Set it to the color behind the chart when it sits on a card. The same applies to `TreeTable`.

## Brand foundations and layout

Open **Brand → Identity → Overview** in Storybook for the typographic name treatment, colour accents, spacing, voice, icons and motion. **Review release** opens a working sheet example.

Use `Grid` for responsive columns. Each track defaults to a minimum of 16rem and shrinks to fit narrower containers. Use `Stack` to space children in a column or a wrapping row. Both accept a numeric `gap` in multiples of `--rai-space` (4px by default). A `Card` groups content visually. Give the content a meaningful heading. Use `Separator` for a thematic break and `aria-hidden` for decorative rules.

```tsx
import { Card, Grid, Separator, Stack } from "@glitchednexus/rai";

<Grid minWidth="14rem" gap={4}>
  <Card>
    <Stack>
      <h2>Identity</h2>
      <Separator />
      <span>Logos and colour references</span>
    </Stack>
  </Card>
  <Card variant="filled">
    <h2>Photography</h2>
  </Card>
</Grid>;
```

## Sheets, dates and files

Use a `SheetTitle` to name each modal panel and include a visible `SheetClose`. The default edge is right. Set `side="left"` on `SheetContent` for the opposite edge.

```tsx
import {
  Button,
  DatePicker,
  FieldLabel,
  FieldRoot,
  FileUpload,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetRoot,
  SheetTitle,
  SheetTrigger,
} from "@glitchednexus/rai";

<SheetRoot>
  <SheetTrigger render={<Button />}>Review release</SheetTrigger>
  <SheetContent>
    <SheetTitle>Campaign artwork</SheetTitle>
    <SheetDescription>Choose a release date and cover.</SheetDescription>
    <FieldRoot>
      <FieldLabel>Release date</FieldLabel>
      <DatePicker name="release" min="2026-01-01" />
    </FieldRoot>
    <label htmlFor="cover">Cover image</label>
    <FileUpload id="cover" name="cover" accept="image/png,image/jpeg" />
    <SheetClose render={<Button />}>Close</SheetClose>
  </SheetContent>
</SheetRoot>;
```

`DatePicker` uses the browser's date control. Values, `min` and `max` use YYYY-MM-DD. Pair two labelled pickers for ranges, as shown in **Date Picker → Range**.

`FileUpload` uses native file selection and drag-and-drop where supported. Associate a visible label using `htmlFor` and `id`. Use `multiple` for batches and `onFilesChange` to receive a `File[]`. The app handles validation, uploads and progress. **File Upload → Image Preview** demonstrates a local preview with sample progress.

## Workspace foundations

Open **Patterns → Workspace → Library** in Storybook. Choose a guideline, toggle the preview or resize the divider. Use the Storybook density menu to preview a different scale. **Foundations → Density → Comparison** shows all three together.

Set `data-rai-density` on the document root for the whole app, including overlays rendered into the body. Set it on a subtree for a local override. At the default root font size, the scale is as follows.

| Density     | Minimum control height | Card padding |
| ----------- | ---------------------- | ------------ |
| compact     | 32px                   | 12px         |
| default     | 40px                   | 16px         |
| comfortable | 48px                   | 24px         |

Density adjusts default buttons, toolbar actions, inputs, select triggers, block skeletons and cards. Explicit small and large button sizes and the navigation header stay stable.

- Use `--rai-gutter` for responsive page margins and `--rai-panel-padding` inside panels.
- Use outlined or filled cards for ordinary groups. Use `variant="raised"` for a subtle shadow. Reserve `--rai-shadow-overlay` for overlays.
- Use `--rai-duration` for short feedback and `--rai-duration-panel` with `--rai-ease-out` for panel movement. Enable transitions inside `prefers-reduced-motion: no-preference`.

### Workspace components

`Container` centers content up to 72rem including gutters. Pass `fluid` for the full available width. `Sidebar` is a navigation landmark. Supply a name and direct links or buttons, mark the active item with `aria-current="page"`, and handle routing in the app.

```tsx
import { Container, Sidebar, SplitPane, Toolbar, ToolbarButton } from "@glitchednexus/rai";

<Container>
  <SplitPane
    label="Library"
    defaultSize={35}
    primary={
      <Sidebar aria-label="Library">
        <a href="/files" aria-current="page">
          Files
        </a>
        <a href="/archive">Archive</a>
      </Sidebar>
    }
    secondary={
      <Toolbar aria-label="File actions">
        <ToolbarButton onClick={rename}>Rename</ToolbarButton>
        <ToolbarButton onClick={archive}>Archive</ToolbarButton>
      </Toolbar>
    }
  />
</Container>;
```

Name the toolbar and use `ToolbarButton` for arrow-key navigation. Set `orientation="vertical"` for up and down navigation. Give icon-only buttons an accessible name.

Name the divider after the primary pane. Drag it or focus it and use Left and Right to resize in five percentage point steps. Home and End select the limits of 15% and 85%. The primary pane starts on the right in RTL layouts. Use `size` with `onSizeChange` for a controlled split or `defaultSize` for an initial percentage.
