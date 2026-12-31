# Workspace controls and navigation

[Rai documentation](../README.md)

## Workspace controls

- **AppSwitcher** takes an `apps` array of unique IDs and labels. Pass the current app ID as `value`. Route or update state in `onValueChange`. Mark unavailable entries with `disabled`. The current item has a check mark. Selecting it again leaves the value unchanged. An empty list disables the trigger. Long labels truncate visually while the accessible name retains the full app name.
- **UserMenu** takes a display `name` and optional avatar `src`. Supply `MenuItem` and `MenuSeparator` children. The app owns account actions. Use the `label` prop to translate either menu trigger. Escape closes the menu and returns focus to its trigger. See [both menus in the Next.js example](../../test/next/app/workspace.tsx).
- **FilterBar** takes a search `label`, controlled `query` and `onQueryChange`. Put extra filters in its children. Supply `onReset` to show the reset action. It clears the query, calls your handler to reset the other filters, then focuses search.

### FilterBar in a registry

Use a distinct `label` for each search region. Give each additional control its own accessible name. Keep filtering and result announcements in the parent. Omit `onReset` for search alone, or pass it only while a filter is active. The reset button never submits an enclosing form.

```tsx
<FilterBar
  label="Search applications"
  query={query}
  onQueryChange={setQuery}
  resetLabel="Clear filters"
  onReset={query || status ? () => setStatus("") : undefined}
>
  <SelectRoot value={status} onValueChange={(value) => setStatus(value ?? "")}>
    <SelectTrigger aria-label="Status" placeholder="All statuses" />
    <SelectContent>
      <SelectItem value="">All statuses</SelectItem>
      <SelectItem value="Live">Live</SelectItem>
      <SelectItem value="Draft">Draft</SelectItem>
    </SelectContent>
  </SelectRoot>
</FilterBar>
```

See **Filter Bar → Application Registry** for a controlled status selector and an empty result state.

## Navigation

Give adjacent pages the same `group` label for a collapsible section. Groups start expanded. Use `collapsedGroups` and `onCollapsedGroupsChange` to store preferences in the app. Collapsing a group keeps its active page mounted. See **Navigation Shell → Grouped**.

Use `NavigationShell` for a full-height app with a hamburger menu, logo and page-specific header tabs. Give every page a unique ID and every tab a unique ID within its page. Pass a React element as `pageLayout` on a standalone page or on each tab.

```tsx
import { NavigationShell } from "@glitchednexus/rai";

export function Workspace() {
  return (
    <NavigationShell
      logo="RAI"
      pages={[
        {
          id: "projects",
          label: "Projects",
          tabs: [
            { id: "active", label: "Active", pageLayout: <ActiveProjects /> },
            { id: "archive", label: "Archive", pageLayout: <Archive /> },
          ],
        },
        { id: "settings", label: "Settings", pageLayout: <Settings /> },
      ]}
    />
  );
}
```

Page `h1` elements in `NavigationShell` and `BaseLayout` use the design guide’s responsive uppercase heading style. Use `rai-display` for the same treatment elsewhere, `rai-description` for muted supporting copy and `rai-metadata` for compact monospace details.

The shell starts with the first page and tab selected. Set `defaultOpen` to start expanded. The sidebar opens below the header without changing the page width. It covers the full page area up to 48rem. Selecting a page keeps the drawer open on desktop and mobile. Use the close button, click outside the drawer or press Escape to dismiss it. Escape and clicks on the page backdrop return focus to the toggle. The slide respects reduced motion.

To persist the navigation panel, pass `open` and `onOpenChange` to `NavigationShell` and store the preference in the app. Use `defaultOpen` for an initial preference only. The `labels` prop accepts `openNavigation`, `closeNavigation` and `main`.

To connect a router, supply `pageId` and `tabId` from the route and update the route through `onPageChange` and `onTabChange`. Clear the tab ID when switching pages. The app owns URL and history management.

For custom navigation, use `BaseLayout` directly with `header`, `pageLayout` and an optional `sidebar`. Control it with `sidebarOpen` and use `sidebarId` to associate your toggle. Pass `onSidebarDismiss` to handle clicks on the page backdrop and make the page inert while open. With a custom header, handle Escape and focus restoration in your app. The layout supplies the header and main landmarks. Give the app root zero outer margin for an edge-to-edge layout.

## Workspace components

Use one `PageHeader` per page. It renders an `h1` and accepts a description, actions and breadcrumb content. Supply links and an `aria-current="page"` label inside the built-in breadcrumb navigation. Keep routing in the app. Give every action a visible label or an accessible name.

```tsx
import { Badge, Button, CommandMenu, DataTable, EmptyState, PageHeader } from "@glitchednexus/rai";
import { useState } from "react";

type Project = { id: string; name: string; complete: boolean };

export function Projects({ rows, create }: { rows: Project[]; create: () => void }) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  return (
    <>
      <PageHeader
        title="Projects"
        description={<span className="rai-metadata">{selectedIds.length} selected</span>}
        actions={
          <CommandMenu
            commands={[
              { id: "create", label: "New project", onSelect: create },
              {
                id: "clear",
                label: "Clear selection",
                disabled: !selectedIds.length,
                onSelect: () => setSelectedIds([]),
              },
            ]}
          />
        }
      />
      <DataTable
        caption="Projects"
        rows={rows}
        getRowId={(row) => row.id}
        selection={{ selectedIds, onChange: setSelectedIds, getRowLabel: (row) => row.name }}
        columns={[
          {
            id: "project",
            header: "Project",
            cell: (row) => row.name,
            compare: (a, b) => a.name.localeCompare(b.name),
          },
          {
            id: "status",
            header: "Status",
            cell: (row) =>
              row.complete ? <Badge tone="success">Complete</Badge> : <Badge>Active</Badge>,
          },
          { id: "id", header: "ID", cell: (row) => row.id, metadata: true },
        ]}
        empty={
          <EmptyState
            title="No projects yet"
            actions={<Button onClick={create}>New project</Button>}
          />
        }
      />
    </>
  );
}
```

- **DataTable** uses a visually hidden caption for its accessible name. Supply stable, unique row and column IDs. A column with `compare` cycles through ascending, descending and original order. Omit `selection` for a read-only table. For selectable rows, supply a distinct `getRowLabel` for each checkbox. Use `filterRow` to filter before sorting and `hiddenColumnIds` to hide optional columns. Keep at least one data column visible. Select all affects only enabled rows on the visible page and preserves other selections. Translate checkboxes with `selection.selectAllLabel` and `selection.selectRowLabel`. The app owns pagination and selection state.
- **Local pagination** runs after filtering and sorting. Pass `pagination={{ page, pageSize: 25, onPageChange: setPage }}`. Page numbers start at one. Reset the page to one when changing filters. The table clamps the rendered page to the available range. For server-side data, keep using a standalone Pagination with the rows for that page.
- **Column resizing** is opt-in per column. Pass `resize: { width, onWidthChange: setWidth }` and keep at least one other column flexible. The width is a pixel preference subject to table content. Drag the separator or use Left and Right for 8px steps. Home and End select the 80px and 960px limits. See **Data Table → Paged**.
- **CommandMenu** opens with its trigger, ⌘K or Ctrl+K. Type to filter, use the arrow keys to highlight an item and press Enter to run it. Escape dismisses the dialog. Give each command a unique ID and descriptive label. Use `shortcut={false}` for additional menus or when the app handles the shortcut.
- **Badge** uses short text with a neutral, info, success or danger tone. Always include the status in words.
- **EmptyState** renders an `h2` with optional `description` and `actions`. Explain why the view is empty and offer a useful next action when available.

### Workspace details

Match each `AccordionTrigger` heading level to the page outline. Use Tab to reach the trigger and Enter or Space to toggle its section.

Open [Description List → Workspace](https://glitchednexus.github.io/awasthi/rai/?path=/story/components-description-list--workspace) for a narrow layout combining text, a decorative logo, people and a keyboard shortcut.

- Use [CodeBlock](../../src/patterns/workspace-details/workspace-details.tsx) with a visible `label` and a `code` string. Plain text is the default. Set `language="json"` to highlight JSON without parsing or reformatting it. The copy action preserves whitespace. Set `copyLabel` to name the action or `hideCopy` to omit it. For lines wider than the container, Tab to the code and use the arrow keys to scroll.
- Give each `DescriptionList` item a unique `term` and a `description` containing text or React content. Use `stacked` to put each value below its term.
- Use one `Kbd` per key, such as `<Kbd>Ctrl</Kbd> + <Kbd>K</Kbd>`. The app handles keyboard events.
- Give `Avatar` a meaningful `name`. It falls back to first and last initials when `src` is absent or fails. Provide `initials` to override the abbreviation. Use `aria-hidden="true"` beside a visible copy of the same name.
- Give `AvatarGroup` an accessible label and each member a stable `id`. The default limit is five visible members. The extra tile shows the remaining count and exposes their names to assistive technology. Set `limit={0}` for the count alone.

### Layout and split panes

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

`Container` centers content up to 72rem including gutters. Pass `fluid` for the full available width. `Sidebar` is a navigation landmark. Supply a name and direct links or buttons, mark the active item with `aria-current="page"`, and handle routing in the app. The excerpt below assumes your app supplies the `rename` and `archive` handlers.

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

## Progress, copying and notifications

Open **Components → Progress → Report Export** in Storybook for a simulated export that uses all four components. The demo runs locally and uses an example URL.

- **Progress** displays a segmented bar and a formatted percentage. Supply a task-specific `label` and a numeric `value` from 0 to 100, or set `min` and `max` for a different range. Pass `value={null}` while the total is unknown. The indeterminate segment stays still with reduced motion.
- **Tooltip** adds a short, noninteractive description on focus or hover. Wrap one focusable element that forwards its ref and event props. Keep an accessible name on the trigger itself. Escape hides the hint. Use `TooltipProvider` to coordinate delays across nearby triggers.
- **CopyButton** copies its `text` on activation and announces success or failure. The browser must allow clipboard writes. Keep the value visible for manual copying in restricted contexts.
- **ToastProvider** renders notifications for its descendants. Mount one near the app root and call `useToastManager()` in a child. Give each notification a concise `title`. Use `timeout: 0` for persistent messages and `actionProps` for an optional action such as Undo. F6 focuses notifications, Tab reaches a toast and Escape dismisses the focused toast. Keep critical errors visible alongside the affected control.

```tsx
import {
  Button,
  CopyButton,
  Progress,
  ToastProvider,
  Tooltip,
  useToastManager,
} from "@glitchednexus/rai";

function Report() {
  const { add } = useToastManager();
  return (
    <>
      <Progress label="Project report" value={100} />
      <code>RPT-042</code>
      <Tooltip content="Copy the report ID to your clipboard">
        <CopyButton label="Copy ID" text="RPT-042" />
      </Tooltip>
      <Button onClick={() => add({ title: "Report ready", type: "success" })}>Show status</Button>
    </>
  );
}

export function Reports() {
  return (
    <ToastProvider>
      <Report />
    </ToastProvider>
  );
}
```

## Sheets, dates and files

Use a `SheetTitle` to name each modal panel and include a visible `SheetClose`. The default edge is right. Set `side="left"` on `SheetContent` for the opposite edge.

```tsx
import {
  Button,
  DatePicker,
  FieldLabel,
  FieldRoot,
  FileUpload,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetRoot,
  SheetTitle,
  SheetTrigger,
} from "@glitchednexus/rai";

<SheetRoot>
  <SheetTrigger render={<Button />}>Review release</SheetTrigger>
  <SheetContent>
    <SheetTitle>Campaign artwork</SheetTitle>
    <SheetDescription>Choose a release date and cover.</SheetDescription>
    <FieldRoot>
      <FieldLabel>Release date</FieldLabel>
      <DatePicker name="release" min="2026-01-01" />
    </FieldRoot>
    <label htmlFor="cover">Cover image</label>
    <FileUpload id="cover" name="cover" accept="image/png,image/jpeg" />
    <SheetClose render={<Button />}>Close</SheetClose>
  </SheetContent>
</SheetRoot>;
```

`DatePicker` uses the browser's date control. Values, `min` and `max` use YYYY-MM-DD. Pair two labelled pickers for ranges, as shown in **Date Picker → Range**.

`FileUpload` uses native file selection and drag-and-drop where supported. Associate a visible label using `htmlFor` and `id`. Use `multiple` for batches and `onFilesChange` to receive a `File[]`. The app handles validation, uploads and progress. **File Upload → Image Preview** demonstrates a local preview with sample progress.
