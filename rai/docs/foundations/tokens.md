# Design tokens

[Rai documentation](../README.md)

Rai provides two framework-independent exports from the palette and semantic declarations. The full `@glitchednexus/rai/styles.css` already includes the same tokens.

- Import `@glitchednexus/rai/tokens.css` for only the CSS custom properties, theme selectors and density overrides. Font files are available separately through `@glitchednexus/rai/fonts.css`.
- Import `@glitchednexus/rai/tokens.json` for a map keyed by theme, density and CSS property name. Each combination includes the full palette and semantic values. References and `light-dark()` are resolved. Lengths and expressions such as `calc()`, `clamp()` and `color-mix()` remain CSS strings.

```js
import tokens from "@glitchednexus/rai/tokens.json" with { type: "json" };

const background = tokens.dark.compact["--rai-color-background"];
const padding = tokens.light.default["--rai-panel-padding"];
```
