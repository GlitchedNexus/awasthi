# Next.js App Router

[Rai documentation](../README.md)

Import `@glitchednexus/rai/styles.css` once in `app/layout.tsx`. If your [Tailwind stylesheet](tailwind.md) already imports Rai, import that stylesheet in the layout instead.

Keep the layout as a Server Component. Put `"use client";` at the top of the file that owns state or event handlers, as in the [profile preview](quick-start.md). Render that component from your page.

If you store a theme preference, set [the theme](../foundations/theming.md) on `<html>` in the initial markup. For `next/font`, see [custom fonts](../styling/fonts.md).
