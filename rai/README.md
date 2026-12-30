# Rai

Rai is a React 19 design system for building forms, dashboards and workspaces. It includes TypeScript declarations, charts, design tokens and compiled CSS. The name comes from राय, the Hindi word for “opinion.”

[Storybook](https://glitchednexus.github.io/awasthi/rai/) · [Documentation](https://github.com/GlitchedNexus/awasthi/blob/main/rai/docs/README.md) · [Changelog](https://github.com/GlitchedNexus/awasthi/blob/main/rai/CHANGELOG.md)

## Install

Use React 19 and React DOM 19. Tailwind CSS is optional.

```sh
npm install @glitchednexus/rai
```

Load the compiled stylesheet once in your application entry point. In Next.js App Router, put this import in the root layout.

```tsx
import "@glitchednexus/rai/styles.css";
```

## Build a profile form

```tsx
import { Button, FieldDescription, FieldLabel, FieldRoot, Input } from "@glitchednexus/rai";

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

## Choose a setup

- [Stylesheets and fonts](https://github.com/GlitchedNexus/awasthi/blob/main/rai/docs/styling/modular-css.md) — load the full bundle, bring your own fonts or choose individual CSS groups.
- [Themes and density](https://github.com/GlitchedNexus/awasthi/blob/main/rai/docs/foundations/theming.md) — follow the system theme or set a preference for your app.
- [Patterns and templates](https://github.com/GlitchedNexus/awasthi/blob/main/rai/docs/composition/patterns.md) — explore workflows and complete screens in Storybook.

Rai is in early development. [Check component maturity](https://github.com/GlitchedNexus/awasthi/blob/main/rai/docs/components/maturity.md) before upgrading between minor versions.

## Contributing

See the [contributor guide](https://github.com/GlitchedNexus/awasthi/blob/main/rai/CONTRIBUTING.md) for local setup, tests and documentation conventions.

## License

MIT. Copyright (c) 2026 Awasthi contributors.
