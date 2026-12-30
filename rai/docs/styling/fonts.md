# Fonts

[Rai documentation](../README.md)

The full stylesheet loads Geist and Geist Mono. With [modular CSS](modular-css.md), import `@glitchednexus/rai/fonts.css` once to include those fonts.

If your app manages fonts, use `@glitchednexus/rai/styles-no-fonts.css` instead. Set `--rai-font-body` and `--rai-font-mono` on the document root in your app CSS. With `next/font`, apply both generated variable classes to `<html>` and reference their variables in these tokens.

For example, if your loader defines `--app-sans` and `--app-mono`, put these overrides after the Rai imports.

```css
:root {
  --rai-font-body: var(--app-sans), system-ui, sans-serif;
  --rai-font-mono: var(--app-mono), monospace;
}
```
