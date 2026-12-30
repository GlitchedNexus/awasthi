# Patterns

[Rai documentation](../README.md)

A pattern addresses one task, such as filtering a list or reviewing a selection. A template combines tasks into a screen or workflow. Find both in [Storybook](https://glitchednexus.github.io/awasthi/rai/).

Start with **Patterns → Workspace details → Overview** in Storybook. It shows how to combine a dismissible Banner, Avatar and AvatarGroup, a DescriptionList, an Accordion with a JSON CodeBlock, and Kbd labels. Give avatars meaningful names, group members stable IDs and description terms unique names. Match each AccordionTrigger’s `headingLevel` to the page outline. Tab between controls and use Enter or Space to toggle a section. Kbd only displays the key name. Register shortcuts in the app.

Use a Client Component for interactive examples. Keep router state, saved preferences and data fetching in the app. To persist the navigation panel, pass `open` and `onOpenChange` to NavigationShell and store the preference in the app. Use `defaultOpen` for an initial preference only. The `labels` prop accepts `openNavigation`, `closeNavigation` and `main`.

## Workspace details

Open **Description List → Workspace** in Storybook for a narrow layout combining text, a decorative logo, people and a keyboard shortcut.

- Give each `DescriptionList` item a unique `term` and a `description` containing text or React content. Use `stacked` to put each value below its term.
- Use one `Kbd` per key, such as `<Kbd>Ctrl</Kbd> + <Kbd>K</Kbd>`. The app handles keyboard events.
- Give `Avatar` a meaningful `name`. It falls back to first and last initials when `src` is absent or fails. Provide `initials` to override the abbreviation. Use `aria-hidden="true"` beside a visible copy of the same name.
- Give `AvatarGroup` an accessible label and each member a stable `id`. The default limit is five visible members. The extra tile shows the remaining count and exposes their names to assistive technology. Set `limit={0}` for the count alone.

## Brand foundations and layout

Open **Brand → Identity → Overview** in Storybook for the typographic name treatment, colour accents, spacing, voice, icons and motion. **Review release** opens a working sheet example.

Use `Grid` for responsive columns. Each track defaults to a minimum of 16rem and shrinks to fit narrower containers. Use `Stack` to space children in a column or a wrapping row. Both accept a numeric `gap` in multiples of `--rai-space` (4px by default). A `Card` groups content visually. Give the content a meaningful heading. Use `Separator` for a thematic break and `aria-hidden` for decorative rules.

```tsx
import { Card, Grid, Separator, Stack } from "@glitchednexus/rai";

<Grid minWidth="14rem" gap={4}>
  <Card>
    <Stack>
      <h2>Identity</h2>
      <Separator />
      <span>Logos and colour references</span>
    </Stack>
  </Card>
  <Card variant="filled">
    <h2>Photography</h2>
  </Card>
</Grid>;
```

### Workspace components

`Container` centers content up to 72rem including gutters. Pass `fluid` for the full available width. `Sidebar` is a navigation landmark. Supply a name and direct links or buttons, mark the active item with `aria-current="page"`, and handle routing in the app.

```tsx
import { Container, Sidebar, SplitPane, Toolbar, ToolbarButton } from "@glitchednexus/rai";

<Container>
  <SplitPane
    label="Library"
    defaultSize={35}
    primary={
      <Sidebar aria-label="Library">
        <a href="/files" aria-current="page">
          Files
        </a>
        <a href="/archive">Archive</a>
      </Sidebar>
    }
    secondary={
      <Toolbar aria-label="File actions">
        <ToolbarButton onClick={rename}>Rename</ToolbarButton>
        <ToolbarButton onClick={archive}>Archive</ToolbarButton>
      </Toolbar>
    }
  />
</Container>;
```

Name the toolbar and use `ToolbarButton` for arrow-key navigation. Set `orientation="vertical"` for up and down navigation. Give icon-only buttons an accessible name.

Name the divider after the primary pane. Drag it or focus it and use Left and Right to resize in five percentage point steps. Home and End select the limits of 15% and 85%. The primary pane starts on the right in RTL layouts. Use `size` with `onSizeChange` for a controlled split or `defaultSize` for an initial percentage.

For full screens, explore [templates](templates.md).
