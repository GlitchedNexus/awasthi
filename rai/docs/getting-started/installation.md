# Installation

[Rai documentation](../README.md)

Use React 19 and React DOM 19. From your application directory, install Rai with your package manager.

```sh
npm install @glitchednexus/rai
```

Rai ships TypeScript declarations and compiled CSS. Import the full stylesheet once in your application entry point, such as `main.tsx`.

```tsx
import "@glitchednexus/rai/styles.css";
```

This includes the component styles and fonts. See [modular CSS](../styling/modular-css.md) for smaller bundles. If you use [Next.js](nextjs.md) or [Tailwind CSS v4](tailwind.md), follow the corresponding setup so you load the styles once.

Try the [quick start](quick-start.md) to check the installation.
