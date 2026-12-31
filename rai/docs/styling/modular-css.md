# Modular CSS

[Rai documentation](../README.md)

Import `@glitchednexus/rai/styles.css` once in React’s `main.tsx` or the Next.js App Router’s `app/layout.tsx`. It includes every component and self-hosted Geist and Geist Mono. Remove any separate `fonts.css` import when using this bundle.

For custom font loading, see [fonts](fonts.md).

For a smaller app, import core and the groups you use. Modular styles leave font loading to you. Add `@glitchednexus/rai/fonts.css` to use Rai’s fonts. A form inside a navigation shell can start with these imports.

```css
@import "@glitchednexus/rai/core.css";
@import "@glitchednexus/rai/forms.css";
@import "@glitchednexus/rai/layout.css";
```

Keep the groups in the order below and load core once. Combining the full stylesheet with individual groups duplicates rules.

| Import                            | Includes                                                                            |
| --------------------------------- | ----------------------------------------------------------------------------------- |
| `@glitchednexus/rai/core.css`     | Required tokens, typography, Text, Button, Checkbox, Input, Icon and Logo           |
| `@glitchednexus/rai/forms.css`    | Fields, pickers, calendars, filters, selection controls and Popover                 |
| `@glitchednexus/rai/layout.css`   | Navigation, grids, cards, badges, avatars and loading states                        |
| `@glitchednexus/rai/overlays.css` | Dialogs, menus, sheets, alerts, tooltips and toasts                                 |
| `@glitchednexus/rai/charts.css`   | Charts, DataTable, Pagination, StatTile, Meter, Sparkline, SegmentedBar and Heatmap |
| `@glitchednexus/rai/advanced.css` | Timeline, DiffView, TreeList, TreeTable and GanttChart                              |
| `@glitchednexus/rai/fonts.css`    | Optional self-hosted Geist and Geist Mono                                           |

For a `BarChart` or `LineChart`, import these two stylesheets.

```css
@import "@glitchednexus/rai/core.css";
@import "@glitchednexus/rai/charts.css";
```

For `TreeTable` or `GanttChart`, add `@glitchednexus/rai/advanced.css` after the two imports above. Both use the table styles in `charts.css`, and `GanttChart` also uses the chart frame.

For `UserMenu`, load `layout.css` for the avatar before `overlays.css`. For `ConfirmDialog` with fields, load `forms.css` before `overlays.css`.
