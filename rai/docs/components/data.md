# Data visualization

[Rai documentation](../README.md)

## Charts and figures

Open **Patterns → Analytics → Overview** for a responsive engineering dashboard and **Data Visualization → Chart → Dashboard Layout** for the original examples. Every chart is built on its own SVG with d3 scales and uses the chart colors from `tokens.css`.

```tsx
import { BarChart, LineChart, StatTile } from "@glitchednexus/rai";

type Week = { week: string; production: number; staging: number };

export function Deployments({ weeks }: { weeks: Week[] }) {
  return (
    <BarChart
      title="Deployments by environment"
      data={weeks}
      category={(row) => row.week}
      categoryLabel="Week"
      series={[
        { id: "production", label: "Production", value: (row) => row.production },
        { id: "staging", label: "Staging", value: (row) => row.staging },
      ]}
      stacked
    />
  );
}
```

### Choosing a chart

| Question                                 | Component        | Data contract                                                                                                                                                 |
| ---------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What fraction belongs to each category?  | `DonutChart`     | Provide `category` and `value`. Use up to eight finite, nonnegative values. A zero total shows the empty state.                                               |
| How do two measurements relate?          | `ScatterChart`   | Provide `category`, `x`, `y`, `xLabel` and `yLabel`. Incomplete and nonfinite pairs are skipped. Arrow keys follow input order, including overlapping points. |
| Where do observations cluster?           | `Histogram`      | Pass numeric samples and an optional integer `bins` from 1 to 100. The default is 10. Nonfinite samples are skipped. Equal samples produce one bin.           |
| Which changes explain the final balance? | `WaterfallChart` | Pass `category`, signed `change` and an optional `initial`. The final row gives the net change and ending balance.                                            |

```tsx
import { Histogram, ScatterChart } from "@glitchednexus/rai";

export function Builds({ runs }: { runs: { id: string; files: number; seconds: number }[] }) {
  return (
    <>
      <Histogram
        title="Build duration"
        description="Seconds per build"
        data={runs.map((run) => run.seconds)}
        bins={8}
        countLabel="Builds"
      />
      <ScatterChart
        title="Build duration by change size"
        data={runs}
        category={(run) => run.id}
        x={(run) => run.files}
        y={(run) => run.seconds}
        xLabel="Files changed"
        yLabel="Duration (s)"
      />
    </>
  );
}
```

In [Analytics](../../src/patterns/analytics/analytics.tsx), the scatter plot and histogram share build durations. Use the scatter plot to inspect a particular build, then check the histogram for the number of builds in its range.

DonutChart keeps zero categories in the table and keyboard order when the total is positive. A zero category has no visible slice. Use distinct category names so users can identify each row, including points that overlap in ScatterChart.

Histogram bins have equal widths. Each range includes its lower edge. Only the final range includes its upper edge. The table and tooltip use interval notation, so `[2, 4)` includes 2 and excludes 4.

WaterfallChart includes an opening row when you pass `initial`, even for `initial={0}`. Omit it to start with the first change. The opening balance, each running balance and the net change must be finite. Rescale extreme values to a smaller unit count before plotting if any calculation overflows.

Use `headingLevel={2}` directly under a page title. Pass `locale` for numeric formatting, `labels.keyboardHint` and `labels.tableView` for translated controls, and `texture` for hatched marks. Set `defaultView="table"` to start with the data.

- **Interactive charts** render inside a `ChartFrame` with a heading and a table toggle that exposes the same data as a sortable `DataTable`. The plot takes one tab stop. Arrow keys move between points, Home and End jump to the ends, and a live region reads each point's values. Hover shows the same values in a tooltip.
- **Series colors** follow `--rai-chart-1` to `--rai-chart-8` in array order, an order that keeps neighbors distinguishable for color-blind readers. Pin `color` on each series when filters can remove some, so the rest keep their colors. A ninth series is an error: fold the rest into one series with `color: "other"`.
- **BarChart** draws columns by default, or bars with `orientation="horizontal"`, side by side or `stacked`. `showValues` prints each bar's value, or each stack's total. `references` adds dashed target or limit lines with their name and number.
- **LineChart** takes dates, numbers or strings on its x axis. Null values leave a gap. `area` washes the area under each line, and `area="stacked"` stacks the series. Set `locale` and `timeZone` for stable server rendering.
- **Heatmap** shades a grid in seven steps of one hue, or with `scale="diverging"` from red through gray to blue around a `midpoint`.
- **StatTile** shows a label, a value that turns compact from 10,000, an optional signed `delta` colored by whether its direction is good, and an optional `Sparkline` trend. Use `size="hero"` for the one figure a view leads with.
- **Meter** shows a measurement within a range. `warningAt` and `criticalAt` change the fill and add an icon and a word, which screen readers also hear.
- **SegmentedBar** splits one whole into parts. The thin bar prints its numbers in the legend; the tall bar prints each share inside its part where it fits.
- Pass `texture` to hatch fills for print or for readers who need more than color. Hatching also turns on in forced-colors mode. Pass `refreshing` to dim a chart while new data loads, so the layout holds still.

## Trees

`TreeList` shows nested items in one column, such as a file browser or a section list. `TreeTable` shows them in a table with columns. Both read your data through accessors, so the items keep their own shape, and both leave moving or fetching data to the app.

```tsx
import { TreeTable, type TreeMove, type TreeTableColumn } from "@glitchednexus/rai";

type Node = { id: string; name: string; owner: string; children?: Node[] };

const columns: TreeTableColumn<Node>[] = [
  { id: "name", header: "Name", cell: (node) => node.name },
  { id: "owner", header: "Owner", cell: (node) => node.owner },
];

export function Folders({ nodes, onMove }: { nodes: Node[]; onMove: (move: TreeMove) => void }) {
  return (
    <TreeTable
      caption="Folders"
      columns={columns}
      items={nodes}
      getItemId={(node) => node.id}
      getItemLabel={(node) => node.name}
      getChildren={(node) => node.children}
      selectionMode="multiple"
      onMove={onMove}
    />
  );
}
```

- **Names.** Give `TreeList` an `aria-label` and `TreeTable` a `caption`. `getItemLabel` returns the plain text used for type-ahead and announcements.
- **Keyboard.** The tree is one tab stop. Up and Down move between rows, Right opens a branch or enters it, Left closes it or goes to the parent, Home and End jump to the ends, `*` opens every branch beside the focused one, and typing jumps to a matching name. Enter calls `onItemAction`; Space selects.
- **Selection.** `selectionMode="single"` marks one row as selected. `"multiple"` adds a checkbox to each row: checking a branch checks everything loaded inside it, and a branch with only some of its contents checked shows a dash. Control it with `selectedIds` and `onSelectionChange`, and open branches with `expandedIds` and `onExpandedChange`.
- **Loading on open.** Return `true` from `hasChildren` for a branch whose children haven't been fetched. When it opens, the tree calls `onLoadChildren(item)` and shows a loading row until the promise settles. The app adds the children to its data. A failed load shows an error row that retries on Enter or click. `labels` changes this text.
- **Reordering.** Pass `onMove` to show a drag grip on each row. Drop on the top or bottom quarter of a row to place an item before or after it, or on the middle to put it inside; a closed branch opens if you hover over it. Keyboard users press Alt with Up or Down to move among siblings, Alt+Right to move into the item above, and Alt+Left to move out of the parent. Each move is announced. An item can never move into its own contents, and `canMove(item, target)` refuses others.
- **TreeTable** also takes `rowHeight` for one-line rows, `stickyColumns` to keep leading columns in view while scrolling sideways, and `onActiveRowChange`, which reports the row under focus or the pointer.

## Gantt chart

`GanttChart` shows a schedule: the same nested, collapsible rows as `TreeTable` on the left, with each task's bar on a timeline to the right. It is read-only.

```tsx
import { GanttChart } from "@glitchednexus/rai";

type Task = {
  id: string;
  name: string;
  start?: Date;
  end?: Date;
  done?: number;
  after?: string[];
  children?: Task[];
};

export function Plan({ tasks, today }: { tasks: Task[]; today: Date }) {
  return (
    <GanttChart
      title="Website relaunch"
      items={tasks}
      getItemId={(task) => task.id}
      getItemLabel={(task) => task.name}
      getChildren={(task) => task.children}
      start={(task) => task.start}
      end={(task) => task.end}
      progress={(task) => task.done}
      dependencies={(task) => task.after}
      today={today}
      zoom="week"
    />
  );
}
```

- **Rows.** Name, start and end columns stay in place while the timeline scrolls sideways, and the header stays in place while the rows scroll under `maxHeight`. Every group starts open. The rows take the tree keyboard: arrows move and open or close groups, and Enter calls `onItemAction`. Screen readers read each task's dates, duration, progress and dependencies from its row.
- **Dates.** `start` and `end` return dates. A group may return null to span its tasks. Dates without a time of day count as whole days, so a task from Monday to Friday fills five days. Set `locale` and `timeZone`, and pass `today` rather than letting the chart read the clock, so server and browser render the same chart.
- **Marks.** A task is a bar whose finished share, from `progress`, is filled in. A group is a thin dark bar across its tasks. `milestone` draws a diamond on the start date. `dependencies` lists the ids that must finish first, drawn as arrows while both rows are shown. `color` picks a chart color, which `legend` explains.
- **Zoom.** `zoom` is `"day"`, `"week"`, `"month"` or `"quarter"`. Day zoom shades weekends.
- **Details.** Hovering or focusing a row shows its dates, duration, progress and dependencies in a tooltip, and focus scrolls the bar into view.
- **Surface.** Sticky columns and the header paint `--rai-tree-surface`, which defaults to the page background. Set it to the color behind the chart when it sits on a card. The same applies to `TreeTable`.
