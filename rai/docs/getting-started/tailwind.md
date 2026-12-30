# Tailwind CSS v4

[Rai documentation](../README.md)

If your project uses Tailwind, put these imports in the global stylesheet. Load each stylesheet only once.

```css
@layer theme, base, rai, components, utilities;
@import "tailwindcss";
@import "@glitchednexus/rai/styles.css";
@import "@glitchednexus/rai/tailwind.css";
```

This enables theme utilities such as `bg-rai-surface` and `text-rai-text`.
