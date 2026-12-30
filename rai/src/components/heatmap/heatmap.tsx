import { useState, type KeyboardEvent, type ReactNode } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { ChartFrame, ChartPlot, ChartTooltip, labelStep, type ChartLabels } from "../chart/chart";
import { numberFormatter, textWidth, useElementWidth } from "../chart/chart-core";
import { DataTable } from "../data-table/data-table";

export type HeatmapProps<Datum> = {
  title: string;
  description?: ReactNode;
  data: readonly Datum[];
  /** The column of each datum. Columns appear in the order they first occur. */
  x: (datum: Datum) => string;
  /** The row of each datum. Rows appear in the order they first occur. */
  y: (datum: Datum) => string;
  value: (datum: Datum) => number | null | undefined;
  /** The table view's header for the row names. Defaults to "Row". */
  yLabel?: string;
  /**
   * "sequential" shades one hue from low to high. "diverging" runs red below the midpoint and
   * blue above it, with gray at the midpoint.
   */
  scale?: "sequential" | "diverging";
  /** The value shown as gray on a diverging scale. Defaults to 0. */
  midpoint?: number;
  /** Fix the value range, so several heatmaps share one scale. */
  domain?: readonly [number, number];
  formatValue?: (value: number) => string;
  locale?: string;
  /** Cell height in pixels. */
  cellHeight?: number;
  /** Open on the table view instead of the chart. */
  defaultView?: "chart" | "table";
  refreshing?: boolean;
  empty?: ReactNode;
  actions?: ReactNode;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  labels?: ChartLabels & { noData?: string };
  className?: string;
};

const SEQUENTIAL = [1, 2, 3, 4, 5, 6, 7].map((step) => `var(--rai-chart-scale-${step})`);
const DIVERGING = [
  "negative-3",
  "negative-2",
  "negative-1",
  "midpoint",
  "positive-1",
  "positive-2",
  "positive-3",
].map((step) => `var(--rai-chart-${step})`);
const GAP = 2;

const unique = (values: readonly string[]) => [...new Set(values)];

/** A grid of cells shaded by value, such as activity by weekday and hour. */
export function Heatmap<Datum>({
  title,
  description,
  data,
  x,
  y,
  value: valueOf,
  yLabel = "Row",
  scale = "sequential",
  midpoint = 0,
  domain: domainInput,
  formatValue,
  locale,
  cellHeight = 28,
  defaultView,
  refreshing,
  empty = "No data to show",
  actions,
  headingLevel,
  labels,
  className,
}: HeatmapProps<Datum>) {
  const [measure, width] = useElementWidth<HTMLDivElement>(640);
  const [active, setActive] = useState<{ row: number; column: number } | null>(null);
  const format = formatValue ?? numberFormatter(locale);
  const noData = labels?.noData ?? "No data";
  const columns = unique(data.map(x));
  const rows = unique(data.map(y));
  const cells = new Map<string, number | null>();
  for (const datum of data) {
    const value = valueOf(datum);
    cells.set(`${y(datum)}\u0000${x(datum)}`, value == null || Number.isNaN(value) ? null : value);
  }
  const cell = (row: number, column: number) =>
    cells.get(`${rows[row]}\u0000${columns[column]}`) ?? null;
  const values = [...cells.values()].filter((value): value is number => value != null);
  const [low, high] =
    domainInput ?? (values.length ? [Math.min(...values), Math.max(...values)] : [0, 1]);
  const palette = scale === "diverging" ? DIVERGING : SEQUENTIAL;

  // Seven equal steps. A diverging scale is symmetric, so equal distances read as equal shades.
  const step = (value: number) => {
    if (scale === "diverging") {
      const reach = Math.max(Math.abs(low - midpoint), Math.abs(high - midpoint)) || 1;
      const position = (value - midpoint) / reach;
      return Math.max(0, Math.min(6, Math.round(position * 3) + 3));
    }
    const span = high - low || 1;
    return Math.max(0, Math.min(6, Math.floor(((value - low) / span) * 7)));
  };

  const left = Math.max(0, ...rows.map(textWidth)) + 12;
  const top = 0;
  const cellWidth = Math.max(
    4,
    (width - left - GAP * (columns.length - 1)) / Math.max(columns.length, 1),
  );
  const plotHeight = rows.length * cellHeight + GAP * (rows.length - 1);
  const height = plotHeight + 24;
  const columnStep = labelStep(columns, cellWidth + GAP);

  function onKeyDown(event: KeyboardEvent) {
    const current = active ?? { row: 0, column: 0 };
    const moves: Record<string, () => { row: number; column: number } | null> = {
      ArrowRight: () =>
        active ? { ...current, column: Math.min(current.column + 1, columns.length - 1) } : current,
      ArrowLeft: () => (active ? { ...current, column: Math.max(current.column - 1, 0) } : current),
      ArrowDown: () =>
        active ? { ...current, row: Math.min(current.row + 1, rows.length - 1) } : current,
      ArrowUp: () => (active ? { ...current, row: Math.max(current.row - 1, 0) } : current),
      Home: () => ({ ...current, column: 0 }),
      End: () => ({ ...current, column: columns.length - 1 }),
      Escape: () => null,
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    setActive(move());
  }

  const activeValue = active ? cell(active.row, active.column) : null;
  const activeTitle = active ? `${rows[active.row]}, ${columns[active.column]}` : "";
  const activeText = activeValue == null ? noData : format(activeValue);

  const table = data.length ? (
    <DataTable
      caption={title}
      rows={rows.map((name, index) => ({ name, index }))}
      getRowId={(row) => row.name}
      columns={[
        { id: "row", header: yLabel, cell: (row) => row.name },
        ...columns.map((column, columnIndex) => ({
          id: `column-${columnIndex}`,
          header: column,
          cell: (row: { index: number }) => {
            const value = cell(row.index, columnIndex);
            return value == null ? "–" : format(value);
          },
        })),
      ]}
    />
  ) : undefined;

  const legend = data.length ? (
    <div className="rai-heatmap-scale" aria-hidden="true">
      <span>
        {format(
          scale === "diverging"
            ? midpoint - Math.max(Math.abs(low - midpoint), Math.abs(high - midpoint))
            : low,
        )}
      </span>
      <span className="rai-heatmap-steps">
        {palette.map((color) => (
          <span key={color} style={{ background: color }} />
        ))}
      </span>
      <span>
        {format(
          scale === "diverging"
            ? midpoint + Math.max(Math.abs(low - midpoint), Math.abs(high - midpoint))
            : high,
        )}
      </span>
    </div>
  ) : undefined;

  return (
    <ChartFrame
      title={title}
      description={description}
      headingLevel={headingLevel}
      legend={legend}
      actions={actions}
      table={table}
      tableLabel={labels?.tableView}
      defaultView={defaultView}
      refreshing={refreshing}
      className={withClassName("rai-heatmap", className)}
    >
      <div ref={measure}>
        {data.length ? (
          <ChartPlot
            title={title}
            hint={labels?.keyboardHint}
            announcement={active ? `${activeTitle}: ${activeText}` : ""}
            width={width}
            height={height}
            plotProps={{
              tabIndex: 0,
              onKeyDown,
              onBlur: () => setActive(null),
              onPointerLeave: () => setActive(null),
            }}
            onPointerMove={(pointerX, pointerY) => {
              const column = Math.floor((pointerX - left) / (cellWidth + GAP));
              const row = Math.floor((pointerY - top) / (cellHeight + GAP));
              setActive(
                column >= 0 && column < columns.length && row >= 0 && row < rows.length
                  ? { row, column }
                  : null,
              );
            }}
            tooltip={
              active && (
                <ChartTooltip
                  x={left + active.column * (cellWidth + GAP) + cellWidth}
                  y={top + active.row * (cellHeight + GAP)}
                  width={width}
                  title={activeTitle}
                  rows={[{ id: "value", label: "", value: activeText }]}
                />
              )
            }
          >
            {rows.map((name, row) => (
              <g key={name}>
                <text
                  className="rai-chart-category"
                  x={0}
                  y={top + row * (cellHeight + GAP) + cellHeight / 2}
                  dy="0.32em"
                >
                  {name}
                </text>
                {columns.map((column, columnIndex) => {
                  const value = cell(row, columnIndex);
                  const isActive = active?.row === row && active.column === columnIndex;
                  return (
                    <rect
                      key={column}
                      className={value == null ? "rai-heatmap-missing" : "rai-heatmap-cell"}
                      data-active={isActive || undefined}
                      x={left + columnIndex * (cellWidth + GAP)}
                      y={top + row * (cellHeight + GAP)}
                      width={cellWidth}
                      height={cellHeight}
                      style={value == null ? undefined : { fill: palette[step(value)] }}
                    />
                  );
                })}
              </g>
            ))}
            <g className="rai-chart-axis">
              {columns.map((column, index) =>
                index % columnStep ? null : (
                  <text
                    key={column}
                    x={left + index * (cellWidth + GAP) + cellWidth / 2}
                    y={height - 6}
                    textAnchor="middle"
                  >
                    {column}
                  </text>
                ),
              )}
            </g>
          </ChartPlot>
        ) : (
          <div className="rai-chart-empty">{empty}</div>
        )}
      </div>
    </ChartFrame>
  );
}
