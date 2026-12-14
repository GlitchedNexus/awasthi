# Zai design system

`zai` is the shared React 19 design system for the Awasthi monorepo. It ships typed React components, compiled component styles, and optional Tailwind v4 theme aliases. Each app manages its own dependencies, framework, and build.

## Develop

From `zai/`, use the Node version in `.node-version` and the pnpm version in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm storybook
pnpm verify
```

Storybook runs on port 6006. Use the theme toolbar to preview light, dark, and system modes. The initial catalog includes Button, Checkbox, Field and Input, Select, Dialog, and Tabs.

Each component has a folder under `src/components/` for its implementation, styles, and any tests or stories that cover it. The Field examples and tests also cover Input.

| Command                    | Checks or output                                                   |
| -------------------------- | ------------------------------------------------------------------ |
| `pnpm check`               | Vite+ formatting, lint, and TypeScript checks                      |
| `pnpm exec vp check --fix` | Formatting and lint fixes                                          |
| `pnpm test`                | Component behavior and accessible semantics                        |
| `pnpm build`               | JavaScript, declarations, and CSS in `dist/`                       |
| `pnpm test:package`        | Built-package exports, server rendering, and a Vite consumer build |
| `pnpm build:storybook`     | Static component catalog in `storybook-static/`                    |

`pnpm verify` runs the same checks as the **Verify Zai** CI job. See [AGENTS.md](AGENTS.md) for the numbered contribution rules.

## Use from an app

1. Install and build Zai before installing a sibling app that uses it.
2. Add `zai` as a pnpm file dependency. For an app at `sharded/apps/web`, the command is `pnpm add zai@file:../../../zai`. Use the path relative to the app's package directory. After rebuilding Zai, run `pnpm install --force` in the app to refresh the local copy.
3. Import `zai/styles.css` once in the app entry point or, for Next.js App Router, in the root layout. Load your app's reset and global styles separately.
4. Import components from `zai`. In a Next.js App Router app, pass event handlers and other client-only props from a Client Component.

```tsx
import { Button, FieldDescription, FieldLabel, FieldRoot, Input } from "zai";
import "zai/styles.css";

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

For a self-contained artifact, run `pnpm build` and then `pnpm pack` in `zai/`. Apps can install the resulting `.tgz` through their package manager and use their own React and React DOM 19 installations.

## Theme

[`src/styles/tokens.css`](src/styles/tokens.css) holds the shared identity. Each color defines its light value first and dark value second. Edit values here to update every app. The same file holds the typography, spacing, corner radii, elevation, and overlay levels. [`src/styles/tailwind.css`](src/styles/tailwind.css) maps these tokens to Tailwind utility names.

Set `data-zai-theme="light"` or `data-zai-theme="dark"` on the document's `<html>` element to select a scheme for the app and its portalled dialogs and menus. Leave the attribute absent to follow the system preference. In an SSR app with a saved preference, set the attribute in the initial markup.

Apps using Tailwind v4 can add this to their Tailwind input CSS and keep the usual compiled stylesheet import in the app entry point.

```css
@import "tailwindcss";
@import "zai/tailwind.css";
```

This adds utilities such as `bg-zai-surface`, `text-zai-text`, `border-zai-border`, and `rounded-zai-control`. Apps that need a theme adjustment can override a `--zai-*` variable in app CSS loaded after `zai/styles.css`.
