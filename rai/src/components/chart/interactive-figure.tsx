import type { ReactNode } from "react";
import { DataTable } from "../data-table/data-table";
import {
  ChartFrame,
  ChartLegend,
  type ChartLegendItem,
  ChartPlot,
  ChartTextures,
  ChartTooltip,
  describeRows,
  useChartId,
  type ChartFrameProps,
  type ChartLabels,
} from "./chart";
import { useChartCursor, useElementWidth, type ChartColor } from "./chart-core";

export type FigureOptions = Pick<
  ChartFrameProps,
  "title" | "description" | "actions" | "refreshing" | "headingLevel" | "defaultView" | "className"
> & {
  height?: number;
  locale?: string;
  empty?: ReactNode;
  labels?: ChartLabels;
  texture?: boolean;
};
type PlotSize = { width: number; height: number; active: number | null; textureId: string };
type Plot = {
  marks: ReactNode;
  hit: (x: number, y: number) => number | null;
  anchor?: { x: number; y: number };
};
export type FigureProps = {
  options: FigureOptions;
  rows: readonly { label: string; values: number[]; color: ChartColor }[];
  categoryLabel: string;
  metrics: readonly { label: string; format: (value: number) => string }[];
  legend?: ChartLegendItem[];
  draw: (size: PlotSize) => Plot;
};

// Both views use the same ordered rows and formatters. Measure only the mounted plot
// so switching back from the table also picks up changes in container width.
export function InteractiveFigure(props: FigureProps) {
  const { options, rows, metrics, categoryLabel, legend } = props;
  const textureId = useChartId();
  const {
    title,
    description,
    actions,
    refreshing,
    headingLevel,
    defaultView,
    className,
    labels,
    empty = "No data",
  } = options;
  return (
    <ChartFrame
      {...{ title, description, actions, refreshing, headingLevel, defaultView, className }}
      tableLabel={labels?.tableView}
      legend={
        rows.length && legend ? (
          <ChartLegend
            items={
              options.texture ? legend.map((item) => ({ ...item, texture: textureId })) : legend
            }
          />
        ) : null
      }
      table={
        rows.length ? (
          <DataTable
            caption={title}
            rows={rows.map((row, id) => ({ ...row, id }))}
            getRowId={(row) => String(row.id)}
            columns={[
              { id: "category", header: categoryLabel, cell: (row) => row.label },
              ...metrics.map(({ label, format }, index) => {
                const value = (row: FigureProps["rows"][number]) => row.values[index]!;
                return {
                  id: String(index),
                  header: label,
                  cell: (row: FigureProps["rows"][number]) => format(value(row)),
                  compare: (a: FigureProps["rows"][number], b: FigureProps["rows"][number]) =>
                    value(a) - value(b),
                };
              }),
            ]}
          />
        ) : undefined
      }
    >
      {rows.length ? (
        <MeasuredPlot {...props} textureId={textureId} />
      ) : (
        <div className="rai-chart-empty">{empty}</div>
      )}
    </ChartFrame>
  );
}

function MeasuredPlot({
  options,
  rows,
  metrics,
  draw,
  textureId,
  legend,
}: FigureProps & { textureId: string }) {
  const [measure, width] = useElementWidth<HTMLDivElement>(640);
  const height = Math.max(160, options.height ?? 280);
  const { active, setActive, plotProps } = useChartCursor(rows.length);
  const { marks, hit, anchor } = draw({ width, height, active, textureId });
  const row = active === null ? undefined : rows[active];
  const details = row
    ? metrics.map(({ label, format }, index) => ({
        id: String(index),
        label,
        value: format(row.values[index]!),
        color: row.color,
      }))
    : [];
  return (
    <div ref={measure}>
      <ChartPlot
        title={options.title}
        hint={options.labels?.keyboardHint}
        width={width}
        height={height}
        plotProps={plotProps}
        onPointerMove={(x, y) => setActive(hit(x, y))}
        announcement={row ? describeRows(row.label, details) : ""}
        tooltip={
          row && anchor ? (
            <ChartTooltip {...anchor} width={width} title={row.label} rows={details} />
          ) : null
        }
      >
        <ChartTextures id={textureId} colors={(legend ?? rows).map((r) => r.color)} />
        {marks}
      </ChartPlot>
    </div>
  );
}
