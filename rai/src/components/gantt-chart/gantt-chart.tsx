import { scaleTime, scaleUtc } from "d3-scale";
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { ChartFrame, ChartLegend, type ChartLegendItem } from "../chart/chart";
import {
  DAY,
  chartColor,
  dateFormats,
  numberFormatter,
  textWidth,
  type ChartColor,
} from "../chart/chart-core";
import { flattenTree, indexTree, type TreeAccessors } from "../../internal/tree/tree-core";
import { TreeTable, type TreeTableColumn } from "../tree-table/tree-table";

export type GanttZoom = "day" | "week" | "month" | "quarter";

/** A left-hand column. Widths are in pixels so the timeline can line up with the rows. */
export type GanttColumn<Item> = Omit<TreeTableColumn<Item>, "width"> & { width: number };

export type GanttLabels = {
  name?: string;
  start?: string;
  end?: string;
  timeline?: string;
  today?: string;
  date?: string;
  duration?: string;
  progress?: string;
  dependsOn?: string;
  quarter?: (quarter: number) => string;
};

export type GanttChartProps<Item> = Omit<TreeAccessors<Item>, "hasChildren"> & {
  title: string;
  description?: ReactNode;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Controls beside the title, such as a zoom switch. */
  actions?: ReactNode;
  items: readonly Item[];
  /**
   * When a task starts and ends. A group may return null to span its children. Dates without a
   * time of day count as whole days, so a task from Monday to Friday fills five days.
   */
  start: (item: Item) => Date | null | undefined;
  end: (item: Item) => Date | null | undefined;
  /** Draws the item as a diamond on its start date. */
  milestone?: (item: Item) => boolean;
  /** The share done, from 0 to 1. */
  progress?: (item: Item) => number | null | undefined;
  /** Ids of the items that must finish before this one starts. */
  dependencies?: (item: Item) => readonly string[] | undefined;
  color?: (item: Item) => ChartColor | undefined;
  /** Explains the colors when `color` encodes something, such as a team. */
  legend?: readonly ChartLegendItem[];
  /** Columns before the timeline. Defaults to name, start and end. */
  columns?: readonly GanttColumn<Item>[];
  zoom?: GanttZoom;
  /** Draws a dashed line on this date. Pass it in, so server and browser agree. */
  today?: Date;
  locale?: string;
  timeZone?: string;
  rowHeight?: number;
  /** Scroll the rows past this height, keeping the header in view. */
  maxHeight?: number | string;
  expandedIds?: readonly string[];
  /** Defaults to every group open. */
  defaultExpandedIds?: readonly string[];
  onExpandedChange?: (ids: string[]) => void;
  onItemAction?: (item: Item) => void;
  labels?: GanttLabels;
  className?: string;
};

type Unit = "day" | "week" | "month" | "quarter" | "year";

const zooms: Record<GanttZoom, { perDay: number; top: Unit; bottom: Unit; grid: Unit }> = {
  day: { perDay: 32, top: "month", bottom: "day", grid: "week" },
  week: { perDay: 12, top: "month", bottom: "week", grid: "week" },
  month: { perDay: 4, top: "year", bottom: "month", grid: "month" },
  quarter: { perDay: 1.5, top: "year", bottom: "quarter", grid: "quarter" },
};

const HEADER = 48;

/** Calendar steps in UTC or in local time, matching the scale. */
function calendar(utc: boolean) {
  const parts = (date: Date) =>
    utc
      ? [date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), date.getUTCDay()]
      : [date.getFullYear(), date.getMonth(), date.getDate(), date.getDay()];
  const make = (year: number, month: number, day: number) =>
    utc ? new Date(Date.UTC(year, month, day)) : new Date(year, month, day);
  const floor = (date: Date, unit: Unit) => {
    const [year = 0, month = 0, day = 1, weekday = 0] = parts(date);
    if (unit === "day") return make(year, month, day);
    if (unit === "week") return make(year, month, day - ((weekday + 6) % 7));
    if (unit === "month") return make(year, month, 1);
    if (unit === "quarter") return make(year, month - (month % 3), 1);
    return make(year, 0, 1);
  };
  const offset = (date: Date, unit: Unit, count: number) => {
    const [year = 0, month = 0, day = 1] = parts(date);
    if (unit === "day") return make(year, month, day + count);
    if (unit === "week") return make(year, month, day + 7 * count);
    if (unit === "month") return make(year, month + count, 1);
    if (unit === "quarter") return make(year, month + 3 * count, 1);
    return make(year + count, 0, 1);
  };
  const segments = (from: Date, to: Date, unit: Unit) => {
    const list: { start: Date; end: Date; date: Date }[] = [];
    for (let date = floor(from, unit); date < to; date = offset(date, unit, 1)) {
      const next = offset(date, unit, 1);
      list.push({ start: date < from ? from : date, end: next > to ? to : next, date });
    }
    return list;
  };
  return { parts, floor, offset, segments };
}

type Placement = { id: string; left: number; top: number; flip: boolean; above: boolean };

type Span = {
  start: Date;
  /** The instant the bar ends. */
  end: Date;
  /** The date shown as the end: the last day for whole-day data. */
  last: Date;
  milestone: boolean;
};

/** A read-only schedule: nested rows on the left, bars on a timeline on the right. */
export function GanttChart<Item>({
  title,
  description,
  headingLevel,
  actions,
  items,
  getItemId,
  getItemLabel,
  getChildren,
  start: startOf,
  end: endOf,
  milestone: milestoneOf,
  progress: progressOf,
  dependencies: dependenciesOf,
  color: colorOf,
  legend,
  columns: columnsProp,
  zoom = "week",
  today,
  locale,
  timeZone,
  rowHeight = 40,
  maxHeight,
  expandedIds: expandedProp,
  defaultExpandedIds,
  onExpandedChange,
  onItemAction,
  labels,
  className,
}: GanttChartProps<Item>) {
  const accessors = { getItemId, getItemLabel, getChildren };
  const { entries } = indexTree(items, accessors);
  const [ownExpanded, setOwnExpanded] = useState<readonly string[]>(
    () =>
      defaultExpandedIds ??
      [...entries].flatMap(([id, entry]) => (entry.childIds.length ? [id] : [])),
  );
  const expandedIds = expandedProp ?? ownExpanded;
  const rows = flattenTree(items, accessors, new Set(expandedIds), new Map()).flatMap((row) =>
    row.kind === "item" ? [row] : [],
  );
  const rowIndex = new Map(rows.map((row, index) => [row.id, index]));
  const [pointerId, setPointerId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const activeId = pointerId ?? focusId;
  const scrollRef = useRef<HTMLDivElement>(null);
  const markerId = `rai-gantt-arrow-${useId().replace(/:/g, "")}`;

  // Spans, with groups that give no dates of their own spanning their children.
  const utc = timeZone === "UTC";
  const cal = calendar(utc);
  const rawDates = [...entries.values()].flatMap(({ item }) =>
    [startOf(item), endOf(item)].filter((date): date is Date => date instanceof Date),
  );
  const formats = dateFormats(rawDates, locale, timeZone);
  const wholeDays = !formats.hasTime;
  const spans = new Map<string, Span>();
  const spanOf = (item: Item): Span | undefined => {
    const id = getItemId(item);
    const children = (getChildren(item) ?? []).flatMap((child) => spanOf(child) ?? []);
    const ownStart = startOf(item);
    const ownEnd = endOf(item);
    let span: Span | undefined;
    if (milestoneOf?.(item) && ownStart) {
      // A whole-day milestone fills its day, so a group ending on it ends that day.
      const end = wholeDays ? cal.offset(ownStart, "day", 1) : ownStart;
      span = { start: ownStart, end, last: ownStart, milestone: true };
    } else {
      const begin =
        ownStart ??
        children.reduce<Date | undefined>((a, b) => (!a || b.start < a ? b.start : a), undefined);
      const finish = ownEnd
        ? wholeDays
          ? cal.offset(ownEnd, "day", 1)
          : ownEnd
        : children.reduce<Date | undefined>((a, b) => (!a || b.end > a ? b.end : a), undefined);
      if (begin && finish) {
        const last = ownEnd ?? (wholeDays ? cal.offset(finish, "day", -1) : finish);
        span = { start: begin, end: finish < begin ? begin : finish, last, milestone: false };
      }
    }
    if (span) spans.set(id, span);
    return span;
  };
  items.forEach(spanOf);

  // The time axis, padded by one unit before and after.
  const { perDay, top, bottom, grid } = zooms[zoom];
  const all = [...spans.values()];
  const first = all.reduce<Date | undefined>(
    (a, b) => (!a || b.start < a ? b.start : a),
    undefined,
  );
  const lastEnd = all.reduce<Date | undefined>((a, b) => (!a || b.end > a ? b.end : a), undefined);
  const anchor = first ?? today ?? new Date(0);
  const domainStart = cal.offset(cal.floor(anchor, bottom), bottom, -1);
  const domainEnd = cal.offset(
    cal.floor(new Date(Number(lastEnd ?? anchor) - 1), bottom),
    bottom,
    2,
  );
  const width = Math.round(((Number(domainEnd) - Number(domainStart)) / DAY) * perDay);
  const scale = (utc ? scaleUtc : scaleTime)().domain([domainStart, domainEnd]).range([0, width]);
  const x = (date: Date) => scale(date);
  const pointX = (date: Date) =>
    wholeDays ? (x(date) + x(cal.offset(date, "day", 1))) / 2 : x(date);

  const labelZone = utc ? "UTC" : timeZone;
  const formatter = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: labelZone });
  const quarterLabel = labels?.quarter ?? ((quarter: number) => `Q${quarter}`);
  const tierLabel = (unit: Unit): ((date: Date) => string) => {
    if (unit === "quarter")
      return (date) => quarterLabel(Math.floor((cal.parts(date)[1] ?? 0) / 3) + 1);
    const options: Record<Exclude<Unit, "quarter">, Intl.DateTimeFormatOptions> = {
      day: { day: "numeric" },
      week: { month: "short", day: "numeric" },
      month: unit === bottom ? { month: "short" } : { month: "long", year: "numeric" },
      year: { year: "numeric" },
    };
    const format = formatter(options[unit]);
    return (date) => format.format(date);
  };
  const tiers = [top, bottom].map((unit) => ({
    unit,
    label: tierLabel(unit),
    segments: cal.segments(domainStart, domainEnd, unit),
  }));
  const weekend = (date: Date) => [0, 6].includes(cal.parts(date)[3] ?? 1);
  const days = zoom === "day" ? cal.segments(domainStart, domainEnd, "day") : [];
  const todayX = today && today >= domainStart && today < domainEnd ? pointX(today) : null;

  // Column text and details.
  const text = {
    name: labels?.name ?? "Name",
    start: labels?.start ?? "Start",
    end: labels?.end ?? "End",
    timeline: labels?.timeline ?? "Timeline",
    today: labels?.today ?? "Today",
    date: labels?.date ?? "Date",
    duration: labels?.duration ?? "Duration",
    progress: labels?.progress ?? "Done",
    dependsOn: labels?.dependsOn ?? "Depends on",
  };
  const dateText = (date: Date) => formats.long(date);
  const percent = numberFormatter(locale, { style: "percent" });
  const durationText = (span: Span) => {
    const length = Number(span.end) - Number(span.start);
    const [unit, amount] =
      wholeDays || length >= 2 * DAY
        ? (["day", length / DAY] as const)
        : (["hour", length / 3_600_000] as const);
    return new Intl.NumberFormat(locale, {
      style: "unit",
      unit,
      unitDisplay: "long",
      maximumFractionDigits: 1,
    }).format(wholeDays ? Math.round(amount) : amount);
  };
  const details = (item: Item) => {
    const id = getItemId(item);
    const span = spans.get(id);
    if (!span) return [];
    const progress = progressOf?.(item);
    const after = (dependenciesOf?.(item) ?? []).flatMap((other) => {
      const entry = entries.get(other);
      return entry ? [getItemLabel(entry.item)] : [];
    });
    return [
      ...(span.milestone
        ? [{ label: text.date, value: dateText(span.start) }]
        : [
            { label: text.start, value: dateText(span.start) },
            { label: text.end, value: dateText(span.last) },
            { label: text.duration, value: durationText(span) },
          ]),
      ...(progress != null ? [{ label: text.progress, value: percent(progress) }] : []),
      ...(after.length ? [{ label: text.dependsOn, value: after.join(", ") }] : []),
    ];
  };

  const columns: readonly GanttColumn<Item>[] = columnsProp ?? [
    { id: "name", header: text.name, cell: getItemLabel, width: 224 },
    {
      id: "start",
      header: text.start,
      cell: (item) => {
        const span = spans.get(getItemId(item));
        return span ? dateText(span.start) : "–";
      },
      width: 120,
      metadata: true,
    },
    {
      id: "end",
      header: text.end,
      cell: (item) => {
        const span = spans.get(getItemId(item));
        return span ? dateText(span.last) : "–";
      },
      width: 120,
      metadata: true,
    },
  ];
  const stickyWidth = columns.reduce((sum, column) => sum + column.width, 0);

  // Marks inside each row's timeline cell.
  const timelineCell = (item: Item) => {
    const id = getItemId(item);
    const span = spans.get(id);
    const color = colorOf?.(item);
    const colorStyle = color != null ? chartColor(color) : undefined;
    const group = (getChildren(item)?.length ?? 0) > 0;
    const active = id === activeId || undefined;
    const rowsShown = details(item);
    let mark: ReactNode = null;
    if (span?.milestone) {
      const from = pointX(span.start);
      mark = (
        <span
          className="rai-gantt-milestone"
          data-gantt-bar={id}
          data-active={active}
          style={{ insetInlineStart: from, "--rai-gantt-color": colorStyle } as CSSProperties}
        />
      );
    } else if (span) {
      const from = x(span.start);
      const to = x(span.end);
      const progress = Math.min(1, Math.max(0, progressOf?.(item) ?? 0));
      mark = group ? (
        <span
          className="rai-gantt-summary"
          data-gantt-bar={id}
          data-active={active}
          style={{ insetInlineStart: from, inlineSize: Math.max(2, to - from) }}
        />
      ) : (
        <span
          className="rai-gantt-bar"
          data-gantt-bar={id}
          data-active={active}
          style={
            {
              insetInlineStart: from,
              inlineSize: Math.max(2, to - from),
              "--rai-gantt-color": colorStyle ?? chartColor(1),
            } as CSSProperties
          }
        >
          {progress > 0 && (
            <span className="rai-gantt-done" style={{ inlineSize: `${progress * 100}%` }} />
          )}
        </span>
      );
    }
    return (
      <>
        <div className="rai-gantt-track" aria-hidden="true">
          {mark}
        </div>
        {rowsShown.length > 0 && (
          <span className="rai-gantt-sr">
            {rowsShown
              .filter((row) => row.label !== text.start && row.label !== text.end)
              .map((row) => `${row.label} ${row.value}`)
              .join(", ")}
          </span>
        )}
      </>
    );
  };

  const header = (
    <>
      <div className="rai-gantt-scale" aria-hidden="true" style={{ inlineSize: width }}>
        {tiers.map((tier, position) => (
          <div key={tier.unit} className="rai-gantt-tier" data-tier={position ? "bottom" : "top"}>
            {tier.segments.map((segment) => (
              <span
                key={Number(segment.date)}
                className="rai-gantt-segment"
                data-weekend={(tier.unit === "day" && weekend(segment.date)) || undefined}
                style={{
                  insetInlineStart: x(segment.start),
                  inlineSize: x(segment.end) - x(segment.start),
                }}
              >
                {/* A part-shown unit at either end keeps its label only when the label fits. */}
                {x(segment.end) - x(segment.start) >= textWidth(tier.label(segment.date)) + 12 && (
                  <span className="rai-gantt-segment-label">{tier.label(segment.date)}</span>
                )}
              </span>
            ))}
          </div>
        ))}
        {todayX != null && (
          <span className="rai-gantt-today" style={{ insetInlineStart: todayX }}>
            {text.today}
          </span>
        )}
      </div>
      <span className="rai-gantt-sr">{text.timeline}</span>
    </>
  );

  const allColumns: TreeTableColumn<Item>[] = [
    ...columns.map((column) => ({ ...column, width: `${column.width}px` })),
    {
      id: "timeline",
      header,
      cell: timelineCell,
      width: `${width}px`,
      className: "rai-gantt-timeline",
    },
  ];

  // Rows are a fixed height, so a row's place on the page follows from its index.
  const centerY = (id: string) => HEADER + (rowIndex.get(id) ?? 0) * rowHeight + rowHeight / 2;
  const bodyHeight = HEADER + rows.length * rowHeight;
  const arrows = rows.flatMap((row) =>
    (dependenciesOf?.(row.item) ?? []).flatMap((before) => {
      const from = spans.get(before);
      const to = spans.get(row.id);
      if (!from || !to || !rowIndex.has(before)) return [];
      const x1 = from.milestone ? pointX(from.start) + 6 : x(from.end);
      const x2 = to.milestone ? pointX(to.start) - 6 : x(to.start);
      const y1 = centerY(before);
      const y2 = centerY(row.id);
      const gap = 8;
      const path =
        x2 - x1 >= 2 * gap
          ? `M${x1},${y1}H${x1 + gap}V${y2}H${x2}`
          : `M${x1},${y1}H${x1 + gap}V${y2 + (y2 > y1 ? -1 : 1) * (rowHeight / 2)}H${x2 - gap}V${y2}H${x2}`;
      return [{ id: `${before}>${row.id}`, path }];
    }),
  );

  const layerStyle: CSSProperties = { insetInlineStart: stickyWidth, inlineSize: width };
  const underlay = (
    <svg
      className="rai-gantt-layer rai-gantt-underlay"
      aria-hidden="true"
      width={width}
      height={bodyHeight}
      style={layerStyle}
    >
      {days
        .filter((day) => weekend(day.date))
        .map((day) => (
          <rect
            key={Number(day.date)}
            className="rai-gantt-weekend"
            x={x(day.start)}
            y={HEADER}
            width={x(day.end) - x(day.start)}
            height={bodyHeight - HEADER}
          />
        ))}
      {cal.segments(domainStart, domainEnd, grid).map((segment) => (
        <line
          key={Number(segment.date)}
          className="rai-gantt-grid"
          x1={x(segment.start)}
          x2={x(segment.start)}
          y1={HEADER}
          y2={bodyHeight}
        />
      ))}
    </svg>
  );
  const overlay = (
    <svg
      className="rai-gantt-layer rai-gantt-overlay"
      aria-hidden="true"
      width={width}
      height={bodyHeight}
      style={layerStyle}
    >
      <defs>
        <marker
          id={markerId}
          viewBox="0 0 6 6"
          refX="6"
          refY="3"
          markerWidth="6"
          markerHeight="6"
          orient="auto"
        >
          <path d="M0,0L6,3L0,6Z" className="rai-gantt-arrowhead" />
        </marker>
      </defs>
      {arrows.map((arrow) => (
        <path
          key={arrow.id}
          className="rai-gantt-dependency"
          data-dependency={arrow.id}
          d={arrow.path}
          markerEnd={`url(#${markerId})`}
        />
      ))}
      {todayX != null && (
        <line
          className="rai-gantt-today-line"
          x1={todayX}
          x2={todayX}
          y1={HEADER}
          y2={bodyHeight}
        />
      )}
    </svg>
  );

  // The tooltip sits outside the scrolling table, so it is never cut off. It is placed from
  // measured positions, in event handlers, and follows the table as it scrolls.
  const bodyRef = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<Placement | null>(null);
  const measure = (id: string | null) => {
    const body = bodyRef.current;
    const scroller = scrollRef.current;
    const bar = id ? scroller?.querySelector(`[data-gantt-bar="${CSS.escape(id)}"]`) : null;
    const row = bar?.closest("tr");
    if (!id || !body || !scroller || !bar || !row) return setPlace(null);
    const area = body.getBoundingClientRect();
    const view = scroller.getBoundingClientRect();
    const mark = bar.getBoundingClientRect();
    const line = row.getBoundingClientRect();
    const rtl = getComputedStyle(scroller).direction === "rtl";
    // The part of the timeline in view, beside the sticky columns.
    const left = rtl ? view.left : view.left + stickyWidth;
    const right = rtl ? view.right - stickyWidth : view.left + scroller.clientWidth;
    const end = Math.max(left, Math.min(mark.right, right));
    const begin = Math.min(right, Math.max(mark.left, left));
    const after = right - end >= 224 || right - end >= begin - left;
    const above = line.top - view.top > view.height / 2;
    setPlace({
      id,
      left: (after ? end + 12 : begin - 12) - area.left,
      top: (above ? line.bottom : line.top) - area.top,
      flip: !after,
      above,
    });
  };
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller || !activeId) return;
    const follow = () => measure(activeId);
    scroller.addEventListener("scroll", follow, { passive: true });
    return () => scroller.removeEventListener("scroll", follow);
  });
  const shown = place && place.id === activeId ? entries.get(place.id) : undefined;

  const reveal = (id: string) => {
    const bar = scrollRef.current?.querySelector(`[data-gantt-bar="${CSS.escape(id)}"]`);
    bar?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  };

  return (
    <ChartFrame
      title={title}
      description={description}
      headingLevel={headingLevel}
      actions={actions}
      legend={legend?.length ? <ChartLegend items={legend} /> : undefined}
      className={withClassName("rai-gantt", className)}
      style={
        {
          "--rai-gantt-row": `${rowHeight}px`,
          "--rai-gantt-header": `${HEADER}px`,
          "--rai-gantt-sticky": `${stickyWidth}px`,
          "--rai-gantt-max-height": typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight,
        } as CSSProperties
      }
    >
      <div className="rai-gantt-body" ref={bodyRef}>
        <TreeTable
          caption={title}
          columns={allColumns}
          items={items}
          {...accessors}
          expandedIds={expandedIds}
          onExpandedChange={(ids) => {
            setOwnExpanded(ids);
            onExpandedChange?.(ids);
          }}
          onItemAction={onItemAction}
          rowHeight={rowHeight}
          stickyColumns={columns.length}
          scrollRef={scrollRef}
          underlay={underlay}
          overlay={overlay}
          onActiveRowChange={(id, source) => {
            if (source === "pointer") {
              setPointerId(id);
              return measure(id ?? focusId);
            }
            setFocusId(id);
            if (id) reveal(id);
            measure(pointerId ?? id);
          }}
        />
        {place && shown && (
          <div
            className="rai-chart-tooltip rai-gantt-tooltip"
            aria-hidden="true"
            style={{
              left: place.left,
              top: place.top,
              transform: `translate(${place.flip ? "-100%" : "0"}, ${place.above ? "-100%" : "0"})`,
            }}
          >
            <div className="rai-chart-tooltip-title">{getItemLabel(shown.item)}</div>
            {details(shown.item).map((row) => (
              <div key={row.label} className="rai-gantt-tooltip-row">
                <span>{row.label}</span>
                <strong>{row.value}</strong>
              </div>
            ))}
          </div>
        )}
      </div>
    </ChartFrame>
  );
}
