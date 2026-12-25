# Rai

[Explore the components in Storybook](https://glitchednexus.github.io/awasthi/rai/)

Rai is a React 19 design system for building forms, dashboards and workspaces. It includes TypeScript declarations, charts, design tokens and compiled CSS. The name comes from राय, the Hindi word for “opinion.”

Rai is in early development. Check release notes before upgrading between minor versions.

## Install

Use a project with React 19 and React DOM 19.

```sh
npm install @glitchednexus/rai
```

## Build a profile form

Load the stylesheet once in your application entry point. In Next.js App Router, move the stylesheet import to your root layout and use a Client Component for interactive controls.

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

For `UserMenu`, load `layout.css` for the avatar before `overlays.css`. For `ConfirmDialog` with fields, load `forms.css` before `overlays.css`.

## Themes and fonts

Set `data-rai-theme="light"` or `data-rai-theme="dark"` on `<html>` to theme the whole app, including menus and dialogs. Omit the attribute to follow the system preference. Use `data-rai-density="compact"` for smaller controls.

For standalone design tokens, use `@glitchednexus/rai/tokens.css` or `@glitchednexus/rai/tokens.json`.

## Optional Tailwind CSS v4 setup

If your project uses Tailwind, put these imports in the global stylesheet. Load each stylesheet only once.

```css
@layer theme, base, rai, components, utilities;
@import "tailwindcss";
@import "@glitchednexus/rai/styles.css";
@import "@glitchednexus/rai/tailwind.css";
```

This enables theme utilities such as `bg-rai-surface` and `text-rai-text`.

## License

MIT. Copyright (c) 2026 Awasthi contributors.
