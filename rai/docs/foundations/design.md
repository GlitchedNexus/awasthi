# Design guide

[Rai documentation](../README.md)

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

## Logo

Open [Brand → Identity → Overview](https://glitchednexus.github.io/awasthi/rai/?path=/story/foundations-brand--overview) for the typographic name treatment, colour accents, spacing, voice, icons and motion. **Review release** opens a working sheet example.

Lattice is Rai’s text-free mark. Its interwoven bars follow the 4px spacing grid. Import `@glitchednexus/rai/logo.svg` through an SVG asset loader. Keep its square proportions and transparent background. Use `alt="Rai"` when the mark stands alone and `alt=""` beside the visible name.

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

Download the SVGs under **Brand → Identity → Overview** or resolve them with your asset loader. Use `@glitchednexus/rai/favicon.svg` for a tab icon that follows the system theme, `@glitchednexus/rai/app-icon.svg` for a padded square tile, and `@glitchednexus/rai/pattern.svg` as a repeating light-surface background. Keep the primary mark neutral. Use the ultramarine, berry and jade tokens for expressive applications.
