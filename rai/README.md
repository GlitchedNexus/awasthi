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

Use `@glitchednexus/rai/styles.css` for the complete library. For a smaller app, replace that single import with core and the groups you use. A form inside a navigation shell can start with these imports.

```css
@import "@glitchednexus/rai/core.css";
@import "@glitchednexus/rai/forms.css";
@import "@glitchednexus/rai/layout.css";
```

Keep the groups in the order below and load core once. Combining the full stylesheet with individual groups duplicates rules.

| Import                            | Includes                                                                           |
| --------------------------------- | ---------------------------------------------------------------------------------- |
| `@glitchednexus/rai/core.css`     | Required tokens, typography, shared states, Button, Checkbox, Input, Icon and Logo |
| `@glitchednexus/rai/forms.css`    | Fields, pickers, filters, calendars, Popover and selection controls                |
| `@glitchednexus/rai/layout.css`   | Navigation, cards, layout primitives, badges, avatars and loading states           |
| `@glitchednexus/rai/overlays.css` | Dialogs, menus, sheets, alerts, tooltips and toasts                                |
| `@glitchednexus/rai/charts.css`   | Charts, DataTable, Pagination, StatTile and Meter                                  |
| `@glitchednexus/rai/advanced.css` | Timeline, DiffView, Tree and GanttChart                                            |

Include groups for nested components too. UserMenu needs layout for Avatar, ConfirmDialog needs forms for its fields and GanttChart needs charts for its frame.

## Themes and fonts

Set `data-rai-theme="light"` or `data-rai-theme="dark"` on `<html>` to theme the whole app, including menus and dialogs. Omit the attribute to follow the system preference. Use `data-rai-density="compact"` for smaller controls.

Import `@glitchednexus/rai/fonts.css` to load Geist and Geist Mono. For standalone design tokens, use `@glitchednexus/rai/tokens.css` or `@glitchednexus/rai/tokens.json`.

## Optional Tailwind CSS v4 setup

If your project uses Tailwind, put these imports in the global stylesheet. Load each stylesheet only once.

```css
@layer theme, base, rai, components, utilities;
@import "tailwindcss";
@import "@glitchednexus/rai/fonts.css";
@import "@glitchednexus/rai/styles.css";
@import "@glitchednexus/rai/tailwind.css";
```

This enables theme utilities such as `bg-rai-surface` and `text-rai-text`.

## License

MIT. Copyright (c) 2026 Awasthi contributors.
