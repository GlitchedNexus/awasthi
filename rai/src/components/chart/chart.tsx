import { useId, useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { ChartColumnIcon, TableIcon } from "lucide-react";
import { withClassName } from "../../internal/utils/class-name";
import { Button } from "../button/button";
import { Icon } from "../icon/icon";
import { chartColor, textWidth, type ChartColor, type ChartReference } from "./chart-core";

export type ChartFrameProps = Omit<ComponentProps<"figure">, "title" | "children"> & {
  /** Names the chart: shown as its heading, the plot's accessible name and the table caption. */
  title: string;
  description?: ReactNode;
  /** The heading level of the title. Defaults to 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  legend?: ReactNode;
  /** Controls shown beside the title, before the table view toggle. */
  actions?: ReactNode;
  /** The chart's data as a table. When given, a toggle switches between the chart and it. */
  table?: ReactNode;
  defaultView?: "chart" | "table";
  /** Keeps the previous render, dimmed, while new data loads. */
  refreshing?: boolean;
  /** The table view toggle's accessible name. Defaults to "Table view". */
  tableLabel?: string;
  children: ReactNode;
};

/** A figure with a title, legend and table view. Every Rai chart renders inside one. */
export function ChartFrame({
  title,
  description,
  headingLevel = 3,
  legend,
  actions,
  table,
  defaultView = "chart",
  refreshing,
  tableLabel = "Table view",
  className,
  children,
  ...props
}: ChartFrameProps) {
  const [view, setView] = useState(defaultView);
  const Heading = `h${headingLevel}` as const;
  const showTable = table != null && view === "table";
  return (
    <figure
      {...props}
      className={withClassName("rai-chart", className)}
      aria-busy={refreshing || undefined}
      data-refreshing={refreshing || undefined}
    >
      <figcaption className="rai-chart-header">
        <div className="rai-chart-heading">
          <Heading className="rai-chart-title">{title}</Heading>
          {description != null && <div className="rai-description">{description}</div>}
        </div>
        {(actions != null || table != null) && (
          <div className="rai-chart-actions">
            {actions}
            {table != null && (
              <Button
                variant="secondary"
                size="sm"
                aria-pressed={showTable}
                aria-label={tableLabel}
                onClick={() => setView(showTable ? "chart" : "table")}
              >
                <Icon icon={showTable ? ChartColumnIcon : TableIcon} />
              </Button>
            )}
          </div>
        )}
      </figcaption>
      {showTable ? (
        <div className="rai-chart-table">{table}</div>
      ) : (
        <>
          {legend}
          <div className="rai-chart-body">{children}</div>
        </>
      )}
    </figure>
  );
}

export type ChartLegendItem = {
  id: string;
  label: ReactNode;
  color: ChartColor;
  /** Mirror the mark: a filled block for bars and areas, a stroke for lines. */
  shape?: "block" | "line";
  /** A value shown after the label, for figures that print no numbers themselves. */
  detail?: ReactNode;
  /** The id of a texture pattern drawn by the chart, so the key matches its mark. */
  texture?: string;
};

export type ChartLegendProps = Omit<ComponentProps<"ul">, "children"> & {
  items: readonly ChartLegendItem[];
};

export function ChartLegend({ items, className, ...props }: ChartLegendProps) {
  return (
    <ul {...props} className={withClassName("rai-chart-legend", className)}>
      {items.map((item) => (
        <li key={item.id}>
          <ChartKey color={item.color} shape={item.shape} texture={item.texture} />
          <span>{item.label}</span>
          {item.detail != null && <span className="rai-chart-legend-detail">{item.detail}</span>}
        </li>
      ))}
    </ul>
  );
}

function ChartKey({
  color,
  shape = "block",
  texture,
}: {
  color: ChartColor;
  shape?: "block" | "line";
  texture?: string;
}) {
  return (
    <svg className="rai-chart-key" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      {shape === "line" ? (
        <line
          x1="0"
          x2="12"
          y1="6"
          y2="6"
          className="rai-chart-line"
          style={{ stroke: chartColor(color) }}
        />
      ) : (
        <rect width="12" height="12" {...fill(color, texture, Boolean(texture))} />
      )}
    </svg>
  );
}

/** Paint for a filled mark: its series color, or its texture when the chart asks for one. */
export function fill(color: ChartColor, texture?: string, textured?: boolean) {
  const pattern = texture ? `url(#${texture}-${color})` : undefined;
  return {
    className: "rai-chart-fill",
    style: {
      fill: textured && pattern ? pattern : chartColor(color),
      "--rai-chart-texture": pattern,
    } as CSSProperties,
  };
}

/** A safe id for SVG paint references, derived from React's id. */
export function useChartId() {
  return `rai-chart-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

const TEXTURE_SPACING = [4, 6, 8, 10];

/**
 * One hatched fill per color slot: 45° for odd slots and 135° for even ones, spaced wider
 * every second pair. Used when a chart sets `texture`, and always in forced-colors mode.
 */
export function ChartTextures({ id, colors }: { id: string; colors: readonly ChartColor[] }) {
  return (
    <defs>
      {[...new Set(colors)].map((color) => {
        const slot = color === "other" ? 9 : color;
        const size = TEXTURE_SPACING[Math.floor((slot - 1) / 2) % TEXTURE_SPACING.length] ?? 4;
        return (
          <pattern
            key={color}
            id={`${id}-${color}`}
            patternUnits="userSpaceOnUse"
            width={size}
            height={size}
            patternTransform={`rotate(${slot % 2 ? 45 : 135})`}
          >
            <rect
              width={size}
              height={size}
              className="rai-chart-texture-ground"
              style={{ fill: chartColor(color) }}
            />
            <line
              x1={size / 2}
              x2={size / 2}
              y1="0"
              y2={size}
              className="rai-chart-texture-ink"
              style={{
                stroke: `color-mix(in oklab, ${chartColor(color)}, var(--rai-color-text) 45%)`,
              }}
            />
          </pattern>
        );
      })}
    </defs>
  );
}

export type TooltipRow = {
  id: string;
  label: string;
  value: string;
  color?: ChartColor;
};

/** Hover and focus details. Screen readers hear the same text through the plot's live region. */
export function ChartTooltip({
  x,
  y,
  width,
  title,
  rows,
}: {
  x: number;
  y: number;
  width: number;
  title: string;
  rows: readonly TooltipRow[];
}) {
  const flip = x > width / 2;
  return (
    <div
      className="rai-chart-tooltip"
      aria-hidden="true"
      style={{
        left: `${(x / width) * 100}%`,
        top: y,
        transform: flip ? "translate(calc(-100% - 12px), 0)" : "translate(12px, 0)",
      }}
    >
      <div className="rai-chart-tooltip-title">{title}</div>
      {rows.map((row) => (
        <div key={row.id} className="rai-chart-tooltip-row">
          {row.color != null ? (
            <span className="rai-chart-tooltip-key" style={{ background: chartColor(row.color) }} />
          ) : (
            <span />
          )}
          <strong>{row.value}</strong>
          <span>{row.label}</span>
        </div>
      ))}
    </div>
  );
}

export const describeRows = (title: string, rows: readonly TooltipRow[]) =>
  `${title}: ${rows.map((row) => `${row.label} ${row.value}`).join(", ")}`;

export type ChartLabels = {
  /** Read after the chart's name on focus. */
  keyboardHint?: string;
  /** The table view toggle's accessible name. */
  tableView?: string;
};

export const defaultHint = "Use the arrow keys to read each value.";

/**
 * The focusable plot. It holds one tab stop, describes how to read it, and announces the
 * active values in a live region. The SVG itself is hidden from assistive technology: the
 * announcements and the table view carry its content.
 */
export function ChartPlot({
  title,
  hint = defaultHint,
  announcement,
  width,
  height,
  plotProps,
  onPointerMove,
  tooltip,
  children,
}: {
  title: string;
  hint?: string;
  announcement: string;
  width: number;
  height: number;
  plotProps: ComponentProps<"div">;
  onPointerMove?: (x: number, y: number) => void;
  tooltip?: ReactNode;
  children: ReactNode;
}) {
  const hintId = useId();
  return (
    <>
      <div
        {...plotProps}
        // A chart is no form fieldset; role="group" gives the plot a name without a landmark.
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
        role="group"
        aria-roledescription="chart"
        aria-label={title}
        aria-describedby={hintId}
        className="rai-chart-plot"
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const scale = box.width ? width / box.width : 1;
          onPointerMove?.((event.clientX - box.left) * scale, (event.clientY - box.top) * scale);
        }}
      >
        <svg
          className="rai-chart-svg"
          viewBox={`0 0 ${width} ${height}`}
          width="100%"
          height={height}
          aria-hidden="true"
        >
          {children}
        </svg>
        {tooltip}
      </div>
      <span id={hintId} hidden>
        {hint}
      </span>
      <div className="rai-chart-announcement" aria-live="polite">
        {announcement}
      </div>
    </>
  );
}

/** Dashed reference lines (target, limit, average) with their name and number. */
export function ChartReferences({
  references,
  orientation,
  scale,
  start,
  end,
  format,
}: {
  references: readonly ChartReference[];
  orientation: "horizontal" | "vertical";
  scale: (value: number) => number;
  start: number;
  end: number;
  format: (value: number) => string;
}) {
  return references.map((reference) => {
    const position = scale(reference.value);
    const text = `${reference.label} ${format(reference.value)}`;
    return orientation === "horizontal" ? (
      <g key={reference.label} className="rai-chart-reference">
        <line x1={start} x2={end} y1={position} y2={position} />
        <text x={start + 4} y={position - 4}>
          {text}
        </text>
      </g>
    ) : (
      <g key={reference.label} className="rai-chart-reference">
        <line y1={start} y2={end} x1={position} x2={position} />
        <text x={position + 4} y={start + 10}>
          {text}
        </text>
      </g>
    );
  });
}

/** Hairline grid with tick labels along the value axis. */
export function ValueAxis({
  ticks,
  scale,
  orientation,
  start,
  end,
  labelAt,
  format,
}: {
  ticks: readonly number[];
  scale: (value: number) => number;
  orientation: "horizontal" | "vertical";
  start: number;
  end: number;
  labelAt: number;
  format: (value: number) => string;
}) {
  return (
    <g className="rai-chart-axis">
      {ticks.map((tick) => {
        const position = scale(tick);
        const baseline = tick === 0;
        return orientation === "horizontal" ? (
          <g key={tick}>
            <line
              className={baseline ? "rai-chart-baseline" : "rai-chart-grid"}
              x1={start}
              x2={end}
              y1={position}
              y2={position}
            />
            <text x={labelAt} y={position} dy="0.32em" textAnchor="end">
              {format(tick)}
            </text>
          </g>
        ) : (
          <g key={tick}>
            <line
              className={baseline ? "rai-chart-baseline" : "rai-chart-grid"}
              y1={start}
              y2={end}
              x1={position}
              x2={position}
            />
            <text x={position} y={labelAt} textAnchor="middle">
              {format(tick)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** Space for the widest tick label of a value axis. */
export const axisLabelWidth = (ticks: readonly number[], format: (value: number) => string) =>
  Math.max(0, ...ticks.map((tick) => textWidth(format(tick)))) + 8;

/** Shows every label that fits, then every second, third and so on. */
export function labelStep(labels: readonly string[], room: number) {
  const widest = Math.max(1, ...labels.map(textWidth)) + 24;
  return Math.max(1, Math.ceil(widest / Math.max(room, 1)));
}
