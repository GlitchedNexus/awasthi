import { scaleBand, scaleLinear } from "d3-scale";
import { stack, stackOffsetDiverging } from "d3-shape";
import type { ReactNode } from "react";
import { withClassName } from "../../internal/utils/class-name";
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
  numberFormatter,
  resolveSeries,
  textWidth,
  useChartCursor,
  useElementWidth,
  valueOf,
  type ChartReference,
  type ChartSeries,
  type ResolvedSeries,
} from "../chart/chart-core";
import { DataTable } from "../data-table/data-table";

export type BarChartProps<Datum> = {
  title: string;
  description?: ReactNode;
  data: readonly Datum[];
  /** Names each bar or group of bars. */
  category: (datum: Datum) => string;
  /** The table view's header for the category column. Defaults to "Category". */
  categoryLabel?: string;
  series: readonly ChartSeries<Datum>[];
  /** Columns grow up from the baseline; bars grow along it, with each name above its bar. */
  orientation?: "vertical" | "horizontal";
  /** Stack the series into one bar per category instead of placing them side by side. */
  stacked?: boolean;
  /** Print each bar's value, or each stack's total, at its end. Label sparingly. */
  showValues?: boolean;
  references?: readonly ChartReference[];
  formatValue?: (value: number) => string;
  locale?: string;
  /** Plot height in pixels for vertical charts. Horizontal charts grow with their categories. */
  height?: number;
  /** Hatch the fills, for print or readers who need more than color. */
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

/** The surface gap between touching marks. */
const GAP = 2;
const MAX_BAR = 24;

type Bar<Datum> = {
  series: ResolvedSeries<Datum>;
  /** Position within a side-by-side group; 0 for stacks. */
  slot: number;
  start: number;
  end: number;
  /** A stacked segment that does not touch the baseline needs a surface gap there. */
  inset: boolean;
};

type Group<Datum> = {
  index: number;
  name: string;
  datum: Datum;
  bars: Bar<Datum>[];
  total: number;
  rows: TooltipRow[];
  /** Value labels: one per bar, or one total at the outer end of a stack. */
  labels: { slot: number; at: number; value: number }[];
};

export function BarChart<Datum>({
  title,
  description,
  data,
  category,
  categoryLabel = "Category",
  series: seriesInput,
  orientation = "vertical",
  stacked = false,
  showValues = false,
  references = [],
  formatValue,
  locale,
  height = 240,
  texture = false,
  defaultView,
  refreshing,
  empty = "No data to show",
  actions,
  headingLevel,
  labels,
  className,
}: BarChartProps<Datum>) {
  const series = resolveSeries(seriesInput);
  const id = useChartId();
  const [measure, width] = useElementWidth<HTMLDivElement>(640);
  const cursor = useChartCursor(data.length);
  const format = formatValue ?? numberFormatter(locale);
  const totalLabel = labels?.total ?? "Total";
  const showTotal = stacked && series.length > 1;

  const layers = stacked
    ? stack<Datum, ResolvedSeries<Datum>>()
        .keys(series)
        .value((datum, entry) => valueOf(entry, datum) ?? 0)
        .offset(stackOffsetDiverging)(data)
    : [];

  const groups: Group<Datum>[] = data.map((datum, index) => {
    const bars: Bar<Datum>[] = stacked
      ? layers.flatMap((layer) => {
          const [start, end] = layer[index] ?? [0, 0];
          return start === end
            ? []
            : [{ series: layer.key, slot: 0, start, end, inset: start !== 0 }];
        })
      : series.flatMap((entry, slot) => {
          const value = valueOf(entry, datum);
          return value == null ? [] : [{ series: entry, slot, start: 0, end: value, inset: false }];
        });
    const total = series.reduce((sum, entry) => sum + (valueOf(entry, datum) ?? 0), 0);
    const rows: TooltipRow[] = series.map((entry) => {
      const value = valueOf(entry, datum);
      return {
        id: entry.id,
        label: entry.label,
        value: value == null ? "–" : format(value),
        color: entry.color,
      };
    });
    if (showTotal) rows.push({ id: "total", label: totalLabel, value: format(total) });
    const ends = bars.map((bar) => bar.end);
    const valueLabels = !showValues
      ? []
      : stacked
        ? bars.length
          ? [{ slot: 0, at: total < 0 ? Math.min(...ends) : Math.max(...ends), value: total }]
          : []
        : bars.map((bar) => ({ slot: bar.slot, at: bar.end, value: bar.end }));
    return { index, name: category(datum), datum, bars, total, rows, labels: valueLabels };
  });

  const extremes = [
    ...groups.flatMap((group) => group.bars.flatMap((bar) => [bar.start, bar.end])),
    ...references.map((reference) => reference.value),
  ];
  const domain = [Math.min(0, ...extremes), Math.max(0, ...extremes)];
  const tickFormat = formatValue ?? axisFormatter(domain, locale);
  const current = cursor.active == null ? undefined : groups[cursor.active];
  const announcement = current ? describeRows(current.name, current.rows) : "";
  const groupSize = stacked ? 1 : series.length;

  const legend =
    series.length > 1 ? (
      <ChartLegend
        items={series.map((entry) => ({
          id: entry.id,
          label: entry.label,
          color: entry.color,
          texture: texture ? id : undefined,
        }))}
      />
    ) : undefined;

  const table = (
    <DataTable
      caption={title}
      rows={groups}
      getRowId={(group) => `${group.index}`}
      columns={[
        {
          id: "category",
          header: categoryLabel,
          cell: (group) => group.name,
          compare: (a, b) => a.name.localeCompare(b.name, locale),
        },
        ...series.map((entry) => ({
          id: entry.id,
          header: entry.label,
          cell: (group: Group<Datum>) => {
            const value = valueOf(entry, group.datum);
            return value == null ? "–" : format(value);
          },
          compare: (a: Group<Datum>, b: Group<Datum>) =>
            (valueOf(entry, a.datum) ?? 0) - (valueOf(entry, b.datum) ?? 0),
        })),
        ...(showTotal
          ? [
              {
                id: "total",
                header: totalLabel,
                cell: (group: Group<Datum>) => format(group.total),
                compare: (a: Group<Datum>, b: Group<Datum>) => a.total - b.total,
              },
            ]
          : []),
      ]}
    />
  );

  const plotSettings = {
    title,
    hint: labels?.keyboardHint,
    announcement,
    width,
    plotProps: cursor.plotProps,
  };
  let plot: ReactNode;

  if (orientation === "vertical") {
    const top = 8 + (showValues ? 16 : 0);
    const bottom = height - 24;
    const y = scaleLinear().domain(domain).nice().range([bottom, top]);
    const ticks = y.ticks(Math.max(2, Math.floor((bottom - top) / 48)));
    const left = axisLabelWidth(ticks, tickFormat);
    const right = width - 4;
    const x = scaleBand<number>()
      .domain(groups.map((group) => group.index))
      .range([left, right])
      .paddingInner(0.25)
      .paddingOuter(0.15);
    const barWidth = Math.max(
      1,
      Math.min(MAX_BAR, (x.bandwidth() - GAP * (groupSize - 1)) / groupSize),
    );
    const groupWidth = barWidth * groupSize + GAP * (groupSize - 1);
    const groupStart = (index: number) => (x(index) ?? 0) + (x.bandwidth() - groupWidth) / 2;
    const bandStart = (index: number) => (x(index) ?? 0) - (x.step() - x.bandwidth()) / 2;
    const step = labelStep(
      groups.map((group) => group.name),
      x.step(),
    );

    plot = (
      <ChartPlot
        {...plotSettings}
        height={height}
        onPointerMove={(pointerX) => {
          const index = Math.floor((pointerX - bandStart(0)) / x.step());
          cursor.setActive(Math.max(0, Math.min(groups.length - 1, index)));
        }}
        tooltip={
          current && (
            <ChartTooltip
              x={groupStart(current.index) + groupWidth}
              y={top}
              width={width}
              title={current.name}
              rows={current.rows}
            />
          )
        }
      >
        <ChartTextures id={id} colors={series.map((entry) => entry.color)} />
        {groups.map((group) => (
          <rect
            key={group.index}
            className="rai-chart-band"
            data-active={current === group || undefined}
            x={bandStart(group.index)}
            width={x.step()}
            y={top}
            height={bottom - top}
          />
        ))}
        <ValueAxis
          ticks={ticks}
          scale={y}
          orientation="horizontal"
          start={left}
          end={right}
          labelAt={left - 8}
          format={tickFormat}
        />
        {groups.map((group) =>
          group.bars.map((bar) => {
            const [from, to] = [y(bar.start), y(bar.end)];
            const inset = bar.inset ? GAP : 0;
            return (
              <rect
                key={`${group.index}-${bar.series.id}`}
                {...fill(bar.series.color, id, texture)}
                x={groupStart(group.index) + bar.slot * (barWidth + GAP)}
                width={barWidth}
                y={to < from ? to : from + inset}
                height={Math.max(0, Math.abs(from - to) - inset)}
              />
            );
          }),
        )}
        {groups.map((group) =>
          group.labels.map((label) => (
            <text
              key={`${group.index}-${label.slot}`}
              className="rai-chart-value"
              x={groupStart(group.index) + label.slot * (barWidth + GAP) + barWidth / 2}
              y={label.at >= 0 ? y(label.at) - 4 : y(label.at) + 12}
              textAnchor="middle"
            >
              {format(label.value)}
            </text>
          )),
        )}
        <line className="rai-chart-baseline" x1={left} x2={right} y1={y(0)} y2={y(0)} />
        <ChartReferences
          references={references}
          orientation="horizontal"
          scale={y}
          start={left}
          end={right}
          format={tickFormat}
        />
        <g className="rai-chart-axis">
          {groups.map((group) =>
            group.index % step ? null : (
              <text
                key={group.index}
                x={(x(group.index) ?? 0) + x.bandwidth() / 2}
                y={height - 6}
                textAnchor="middle"
              >
                {group.name}
              </text>
            ),
          )}
        </g>
      </ChartPlot>
    );
  } else {
    const barHeight = groupSize === 1 ? 16 : 10;
    const nameHeight = 20;
    const blockHeight = barHeight * groupSize + GAP * (groupSize - 1);
    const rowHeight = nameHeight + blockHeight + 12;
    const plotHeight = rowHeight * groups.length;
    const fullHeight = plotHeight + 24;
    // Room beyond each end of the axis for the value labels that sit there.
    const labelRoom = (side: 1 | -1) =>
      Math.max(
        0,
        ...groups.flatMap((group) =>
          group.labels
            .filter((label) => Math.sign(label.at) === side)
            .map((label) => textWidth(format(label.value)) + 8),
        ),
      );
    const x = scaleLinear()
      .domain(domain)
      .nice()
      .range([labelRoom(-1), width - Math.max(8, labelRoom(1))]);
    const ticks = x.ticks(Math.max(2, Math.floor(width / 100)));
    const barTop = (group: Group<Datum>, slot: number) =>
      group.index * rowHeight + nameHeight + slot * (barHeight + GAP);

    plot = (
      <ChartPlot
        {...plotSettings}
        height={fullHeight}
        onPointerMove={(_, pointerY) => {
          cursor.setActive(
            Math.max(0, Math.min(groups.length - 1, Math.floor(pointerY / rowHeight))),
          );
        }}
        tooltip={
          current && (
            <ChartTooltip
              x={width / 2}
              y={barTop(current, groupSize)}
              width={width}
              title={current.name}
              rows={current.rows}
            />
          )
        }
      >
        <ChartTextures id={id} colors={series.map((entry) => entry.color)} />
        {groups.map((group) => (
          <rect
            key={group.index}
            className="rai-chart-band"
            data-active={current === group || undefined}
            x={0}
            width={width}
            y={group.index * rowHeight}
            height={rowHeight - 4}
          />
        ))}
        <ValueAxis
          ticks={ticks}
          scale={x}
          orientation="vertical"
          start={0}
          end={plotHeight}
          labelAt={fullHeight - 6}
          format={tickFormat}
        />
        {groups.map((group) => (
          <g key={group.index}>
            <text className="rai-chart-category" x={0} y={group.index * rowHeight + 14}>
              {group.name}
            </text>
            {group.bars.map((bar) => {
              const [from, to] = [x(bar.start), x(bar.end)];
              const inset = bar.inset ? GAP : 0;
              return (
                <rect
                  key={bar.series.id}
                  {...fill(bar.series.color, id, texture)}
                  x={to > from ? from + inset : to}
                  width={Math.max(0, Math.abs(to - from) - inset)}
                  y={barTop(group, bar.slot)}
                  height={barHeight}
                />
              );
            })}
            {group.labels.map((label) => (
              <text
                key={label.slot}
                className="rai-chart-value"
                x={label.at >= 0 ? x(label.at) + 4 : x(label.at) - 4}
                y={barTop(group, label.slot) + barHeight / 2}
                dy="0.32em"
                textAnchor={label.at >= 0 ? "start" : "end"}
              >
                {format(label.value)}
              </text>
            ))}
          </g>
        ))}
        <line className="rai-chart-baseline" x1={x(0)} x2={x(0)} y1={0} y2={plotHeight} />
        <ChartReferences
          references={references}
          orientation="vertical"
          scale={x}
          start={0}
          end={plotHeight}
          format={tickFormat}
        />
      </ChartPlot>
    );
  }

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
      className={withClassName("rai-bar-chart", className)}
    >
      {/* Always measured, so a chart that starts empty sizes itself when data arrives. */}
      <div ref={measure}>{data.length ? plot : <div className="rai-chart-empty">{empty}</div>}</div>
    </ChartFrame>
  );
}
