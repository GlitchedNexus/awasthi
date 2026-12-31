# Typography

[Rai documentation](../README.md)

`Text` defaults to a span with body styling. Choose the HTML element with `as` and the appearance with `variant`. For example, use the same heading preset at different levels in the document outline.

```tsx
import { Stack, Text } from "@glitchednexus/rai";

export function ProjectSummary() {
  return (
    <Stack gap={2}>
      <Text as="h2" variant="heading">
        Project access
      </Text>
      <Text as="p">Only team members can see this project.</Text>
      <Text as="code" variant="code" size="sm">
        PRJ-042
      </Text>
      <Text variant="caption" tone="success" weight="medium">
        Access granted
      </Text>
    </Stack>
  );
}
```

The presets are `display`, `heading`, `body`, `label`, `caption` and `code`. Override any preset with `size` (xs, sm, md, lg, display), `weight` (light, regular, medium), `font` (body, mono) or `tone` (default, muted, info, success, warning, danger, inherit). Use `as="label"` with `htmlFor` for a form label. The styles ship in `core.css`.
