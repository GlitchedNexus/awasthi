import { scaleLinear, scalePoint, scaleTime, scaleUtc } from "d3-scale";
import { area as areaShape, line as lineShape, stack, stackOffsetNone } from "d3-shape";
import type { ReactNode } from "react";
import { withClassName } from "../../class-name";
import {
  ChartFrame,
  ChartLegend,
  ChartPlot,
  ChartReferences,
  ChartTextures,
  ChartTooltip,
  ValueAxis,
  axisLabelWidth,
  describeRows,
  fill,
  labelStep,
  useChartId,
  type ChartLabels,
  type TooltipRow,
} from "../chart/chart";
import {
  axisFormatter,
  chartColor,
  nearestIndex,
  numberFormatter,
  resolveSeries,
  useChartCursor,
  useElementWidth,
  valueOf,
  type ChartReference,
  type ChartSeries,
  type ResolvedSeries,
} from "../chart/chart-core";
import { DataTable } from "../data-table/data-table";

export type LineChartX = Date | number | string;

export type LineChartProps<Datum> = {
  title: string;
  description?: ReactNode;
  /** Data in x order. */
  data: readonly Datum[];
  /** Dates and numbers sit on a continuous axis; strings sit at even steps. */
  x: (datum: Datum) => LineChartX;
  /** The table view's header for the x column. Defaults to "Date". */
  xLabel?: string;
  series: readonly ChartSeries<Datum>[];
  /** Wash the area under each line, or stack the series as areas that add up. */
  area?: boolean | "stacked";
  /** Start the value axis at zero. Defaults to true; areas always start at zero. */
  includeZero?: boolean;
  references?: readonly ChartReference[];
  formatValue?: (value: number) => string;
  /** Formats x values on the axis. */
  formatX?: (value: LineChartX) => string;
  /** Formats the x value in the tooltip, table and announcements. Defaults to formatX. */
  formatXDetail?: (value: LineChartX) => string;
  locale?: string;
  /** Time zone for date labels. With "UTC", axis ticks also fall on UTC days and months. */
  timeZone?: string;
  height?: number;
  /** Hatch stacked area fills, for print or readers who need more than color. */
  texture?: boolean;
  /** Open on the table view instead of the chart. */
  defaultView?: "chart" | "table";
  refreshing?: boolean;
  empty?: ReactNode;
  actions?: ReactNode;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  labels?: ChartLabels & { total?: string };
  className?: string;
};

type Point<Datum> = {
  index: number;
  datum: Datum;
  x: LineChartX;
  at: number;
  /** Each series' [base, top]: base is 0 unless the areas stack. Null where a value is missing. */
  values: ([number, number] | null)[];
  rows: TooltipRow[];
};

const DAY = 86_400_000;

function xFormats(values: readonly LineChartX[], locale?: string, timeZone?: string) {
  const dates = values.filter((value): value is Date => value instanceof Date);
  const times = dates.map(Number);
  const span = times.length ? Math.max(...times) - Math.min(...times) : 0;
  // Show a time of day only when the dates carry one, in the zone the labels use.
  const clock = new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  });
  const hasTime = dates.some((date) => clock.format(date) !== "00:00");
  const short = new Intl.DateTimeFormat(
    locale,
    span > 300 * DAY
      ? { month: "short", year: "numeric", timeZone }
      : hasTime && span <= 2 * DAY
        ? { hour: "numeric", minute: "2-digit", timeZone }
        : { month: "short", day: "numeric", timeZone },
  );
  const long = new Intl.DateTimeFormat(
    locale,
    hasTime
      ? { dateStyle: "medium", timeStyle: "short", timeZone }
      : { dateStyle: "medium", timeZone },
  );
  const number = numberFormatter(locale);
  const text = (formatter: Intl.DateTimeFormat) => (value: LineChartX) =>
    value instanceof Date
      ? formatter.format(value)
      : typeof value === "number"
        ? number(value)
        : value;
  return { short: text(short), long: text(long) };
}

export function LineChart<Datum>({
  title,
  description,
  data,
  x: xOf,
  xLabel = "Date",
  series: seriesInput,
  area = false,
  includeZero = true,
  references = [],
  formatValue,
  formatX,
  formatXDetail,
  locale,
  timeZone,
  height = 240,
  texture = false,
  defaultView,
  refreshing,
  empty = "No data to show",
  actions,
  headingLevel,
  labels,
  className,
}: LineChartProps<Datum>) {
  const series = resolveSeries(seriesInput);
  const id = useChartId();
  const [measure, width] = useElementWidth<HTMLDivElement>(640);
  const cursor = useChartCursor(data.length);
  const format = formatValue ?? numberFormatter(locale);
  const xs = data.map(xOf);
  const formats = xFormats(xs, locale, timeZone);
  const shortX = formatX ?? formats.short;
  const longX = formatXDetail ?? formatX ?? formats.long;
  const stacked = area === "stacked";
  const totalLabel = labels?.total ?? "Total";

  const layers = stacked
    ? stack<Datum, ResolvedSeries<Datum>>()
        .keys(series)
        .value((datum, entry) => valueOf(entry, datum) ?? 0)
        .offset(stackOffsetNone)(data)
    : [];
  const valuesAt = (datum: Datum, index: number) =>
    series.map((entry, position): [number, number] | null => {
      if (stacked) {
        const point = layers[position]?.[index];
        return point ? [point[0], point[1]] : null;
      }
      const value = valueOf(entry, datum);
      return value == null ? null : [0, value];
    });

  const top = 8;
  const bottom = height - 24;
  const rawValues = data.flatMap((datum, index) =>
    valuesAt(datum, index).flatMap((pair) => pair ?? []),
  );
  const zero = includeZero || area !== false;
  const extremes = [
    ...(zero ? [0] : []),
    ...(stacked || zero ? rawValues : rawValues.filter((_, index) => index % 2)),
    ...references.map((reference) => reference.value),
  ];
  const domain = extremes.length ? [Math.min(...extremes), Math.max(...extremes)] : [0, 1];
  if (domain[0] === domain[1]) domain[1] = (domain[0] ?? 0) + 1;
  const tickFormat = formatValue ?? axisFormatter(domain, locale);
  const y = scaleLinear().domain(domain).nice().range([bottom, top]);
  const yTicks = y.ticks(Math.max(2, Math.floor((bottom - top) / 48)));
  const left = axisLabelWidth(yTicks, tickFormat);
  const right = width - 8;
  const xTickCount = Math.max(2, Math.floor((right - left) / 90));

  // Keeps every label that fits beside its neighbors: every one, every second, and so on.
  const thin = <Tick extends LineChartX>(ticks: Tick[]) => {
    const room = ticks.length > 1 ? (right - left) / (ticks.length - 1) : right - left;
    const step = labelStep(
      ticks.map((tick) => shortX(tick)),
      room,
    );
    return ticks.filter((_, index) => index % step === 0);
  };
  // Dates and numbers sit on a continuous axis; strings sit at even steps.
  const [first, last] = [xs[0], xs[xs.length - 1]];
  let position: (value: LineChartX) => number;
  let xTicks: LineChartX[];
  if (first instanceof Date && last instanceof Date) {
    // Ticks fall on whole days and months in the zone the labels are written in.
    const scale = (timeZone === "UTC" ? scaleUtc() : scaleTime())
      .domain([first, last])
      .range([left, right]);
    position = (value) => scale(value as Date);
    xTicks = thin(scale.ticks(xTickCount));
  } else if (typeof first === "number" && typeof last === "number") {
    const scale = scaleLinear().domain([first, last]).range([left, right]);
    position = (value) => scale(value as number);
    xTicks = thin(scale.ticks(xTickCount));
  } else {
    const names = xs.map(String);
    const scale = scalePoint<string>().domain(names).range([left, right]).padding(0.25);
    position = (value) => scale(String(value)) ?? left;
    const step = labelStep(
      names.map((name) => shortX(name)),
      scale.step(),
    );
    xTicks = xs.filter((_, index) => index % step === 0);
  }

  const points: Point<Datum>[] = data.map((datum, index) => {
    const x = xs[index] ?? index;
    const rows: TooltipRow[] = series.map((entry) => {
      const value = valueOf(entry, datum);
      return {
        id: entry.id,
        label: entry.label,
        value: value == null ? "–" : format(value),
        color: entry.color,
      };
    });
    if (stacked && series.length > 1) {
      const total = series.reduce((sum, entry) => sum + (valueOf(entry, datum) ?? 0), 0);
      rows.push({ id: "total", label: totalLabel, value: format(total) });
    }
    return { index, datum, x, at: position(x), values: valuesAt(datum, index), rows };
  });

  const current = cursor.active == null ? undefined : points[cursor.active];
  const announcement = current ? describeRows(longX(current.x), current.rows) : "";
  const linePath = (slot: number) =>
    lineShape<Point<Datum>>()
      .defined((point) => point.values[slot] != null)
      .x((point) => point.at)
      .y((point) => y(point.values[slot]?.[1] ?? 0))(points) ?? "";
  const areaPath = (slot: number) =>
    areaShape<Point<Datum>>()
      .defined((point) => point.values[slot] != null)
      .x((point) => point.at)
      .y0((point) => y(point.values[slot]?.[0] ?? 0))
      .y1((point) => y(point.values[slot]?.[1] ?? 0))(points) ?? "";
  // Markers sit on the active point, or on each line's last value.
  const markers = series.flatMap((entry, slot) => {
    const point =
      current ?? [...points].reverse().find((candidate) => candidate.values[slot] != null);
    const value = point?.values[slot];
    return point && value ? [{ entry, at: point.at, value: value[1] }] : [];
  });

  const legend =
    series.length > 1 ? (
      <ChartLegend
        items={series.map((entry) => ({
          id: entry.id,
          label: entry.label,
          color: entry.color,
          shape: stacked ? "block" : "line",
          texture: stacked && texture ? id : undefined,
        }))}
      />
    ) : undefined;

  const table = (
    <DataTable
      caption={title}
      rows={points}
      getRowId={(point) => `${point.index}`}
      columns={[
        {
          id: "x",
          header: xLabel,
          cell: (point) => longX(point.x),
          compare: (a, b) => a.index - b.index,
        },
        ...series.map((entry) => ({
          id: entry.id,
          header: entry.label,
          cell: (point: Point<Datum>) => {
            const value = valueOf(entry, point.datum);
            return value == null ? "–" : format(value);
          },
          compare: (a: Point<Datum>, b: Point<Datum>) =>
            (valueOf(entry, a.datum) ?? 0) - (valueOf(entry, b.datum) ?? 0),
        })),
      ]}
    />
  );

  const plot = (
    <ChartPlot
      title={title}
      hint={labels?.keyboardHint}
      announcement={announcement}
      width={width}
      height={height}
      plotProps={cursor.plotProps}
      onPointerMove={(pointerX) =>
        cursor.setActive(
          nearestIndex(
            points.map((point) => point.at),
            pointerX,
          ),
        )
      }
      tooltip={
        current && (
          <ChartTooltip
            x={current.at}
            y={top}
            width={width}
            title={longX(current.x)}
            rows={current.rows}
          />
        )
      }
    >
      <ChartTextures id={id} colors={series.map((entry) => entry.color)} />
      <ValueAxis
        ticks={yTicks}
        scale={y}
        orientation="horizontal"
        start={left}
        end={right}
        labelAt={left - 8}
        format={tickFormat}
      />
      <g className="zai-chart-axis">
        {xTicks.map((tick) => (
          <text key={String(+tick)} x={position(tick)} y={height - 6} textAnchor="middle">
            {shortX(tick)}
          </text>
        ))}
      </g>
      {area !== false &&
        series.map((entry, slot) => {
          const paint = fill(entry.color, id, stacked && texture);
          return (
            <path
              key={entry.id}
              d={areaPath(slot)}
              className={`${paint.className} zai-chart-area${stacked ? " zai-chart-area-stacked" : ""}`}
              style={paint.style}
            />
          );
        })}
      <ChartReferences
        references={references}
        orientation="horizontal"
        scale={y}
        start={left}
        end={right}
        format={tickFormat}
      />
      {current && (
        <line
          className="zai-chart-crosshair"
          x1={current.at}
          x2={current.at}
          y1={top}
          y2={bottom}
        />
      )}
      {series.map((entry, slot) => (
        <path
          key={entry.id}
          d={linePath(slot)}
          className="zai-chart-line"
          style={{ stroke: chartColor(entry.color) }}
        />
      ))}
      {markers.map((marker) => (
        <g key={marker.entry.id}>
          <circle className="zai-chart-ring" cx={marker.at} cy={y(marker.value)} r={6} />
          <circle
            cx={marker.at}
            cy={y(marker.value)}
            r={4}
            style={{ fill: chartColor(marker.entry.color) }}
          />
        </g>
      ))}
    </ChartPlot>
  );

  return (
    <ChartFrame
      title={title}
      description={description}
      headingLevel={headingLevel}
      legend={data.length ? legend : undefined}
      actions={actions}
      table={data.length ? table : undefined}
      tableLabel={labels?.tableView}
      defaultView={defaultView}
      refreshing={refreshing}
      className={withClassName("zai-line-chart", className)}
    >
      {/* Always measured, so a chart that starts empty sizes itself when data arrives. */}
      <div ref={measure}>{data.length ? plot : <div className="zai-chart-empty">{empty}</div>}</div>
    </ChartFrame>
  );
}
