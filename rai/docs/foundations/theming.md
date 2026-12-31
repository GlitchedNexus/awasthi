# Themes

[Rai documentation](../README.md)

Set `data-rai-theme="light"` or `data-rai-theme="dark"` on the document's `<html>` element to select a scheme for the app and its portalled dialogs and menus. Leave the attribute absent to follow the system preference. In an SSR app with a saved preference, set the attribute in the initial markup.

Override individual `--rai-*` variables in your app CSS after loading the Rai stylesheet.

Set the theme and [density](density.md) independently. This example uses compact controls on dark surfaces.

```html
<html data-rai-theme="dark" data-rai-density="compact">
```

See [design tokens](tokens.md) for the available CSS variables.
