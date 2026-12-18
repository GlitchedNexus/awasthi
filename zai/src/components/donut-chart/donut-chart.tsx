import { arc, pie } from "d3-shape";
import { fill } from "../chart/chart";
import { MAX_SERIES, numberFormatter, textWidth, type ChartColor } from "../chart/chart-core";
import { InteractiveFigure, type FigureOptions } from "../chart/interactive-figure";

export type DonutChartProps<Datum> = FigureOptions & {
  data: readonly Datum[];
  category: (datum: Datum) => string;
  value: (datum: Datum) => number;
  color?: (datum: Datum) => ChartColor;
  categoryLabel?: string;
  valueLabel?: string;
  shareLabel?: string;
  formatValue?: (value: number) => string;
};

export function DonutChart<Datum>(props: DonutChartProps<Datum>) {
  const {
    data,
    category,
    value,
    color,
    categoryLabel = "Category",
    valueLabel = "Value",
    shareLabel = "Share",
    formatValue = numberFormatter(props.locale),
  } = props;
  const percent = numberFormatter(props.locale, { style: "percent", maximumFractionDigits: 1 });
  const slices = data.map((datum, index) => ({
    label: category(datum),
    amount: value(datum),
    color: color?.(datum) ?? ((index + 1) as ChartColor),
  }));
  if (slices.length > MAX_SERIES)
    throw new RangeError("Group small categories into Other to show at most eight slices.");
  if (slices.some((s) => !Number.isFinite(s.amount) || s.amount < 0))
    throw new RangeError("Donut values must be finite and nonnegative.");
  const total = slices.reduce((sum, s) => sum + s.amount, 0);
  if (!Number.isFinite(total)) throw new RangeError("Donut total must be finite.");
  const rows = total ? slices.map((s) => ({ ...s, values: [s.amount, s.amount / total] })) : [];
  const arcs = pie<(typeof rows)[number]>()
    .sort(null)
    .value((row) => row.amount)(rows);
  return (
    <InteractiveFigure
      options={props}
      rows={rows}
      categoryLabel={categoryLabel}
      metrics={[
        { label: valueLabel, format: formatValue },
        { label: shareLabel, format: percent },
      ]}
      legend={rows.map((row, index) => ({
        id: String(index),
        label: row.label,
        color: row.color,
        detail: percent(row.amount / total),
      }))}
      draw={({ width, height, active, textureId }) => {
        const outer = Math.min(width, height) * 0.47,
          inner = outer * 0.62;
        const shape = arc<(typeof arcs)[number]>().innerRadius(inner).outerRadius(outer);
        const current = active == null ? undefined : arcs[active];
        const [dx, dy] = current ? shape.centroid(current) : [0, 0];
        const center = formatValue(current?.value ?? total);
        return {
          anchor: { x: width / 2 + dx, y: height / 2 + dy },
          hit: (x, y) => {
            const a = x - width / 2,
              b = y - height / 2,
              r = Math.hypot(a, b);
            if (r < inner || r > outer) return null;
            const angle = (Math.atan2(a, -b) + Math.PI * 2) % (Math.PI * 2);
            const index = arcs.findIndex((d) => angle >= d.startAngle && angle < d.endAngle);
            return index < 0 ? null : index;
          },
          marks: (
            <g transform={`translate(${width / 2} ${height / 2})`}>
              {arcs.map(
                (d, i) =>
                  d.value > 0 && (
                    <path
                      key={i}
                      d={shape(d) ?? undefined}
                      {...fill(d.data.color, textureId, props.texture)}
                      stroke="var(--zai-color-surface)"
                      strokeWidth={2}
                      opacity={current && current !== d ? 0.6 : 1}
                    />
                  ),
              )}
              <text
                className="zai-chart-category"
                textAnchor="middle"
                dy=".35em"
                style={{
                  fontSize: Math.min(22, ((inner * 2) / Math.max(1, textWidth(center))) * 10),
                }}
              >
                {center}
              </text>
            </g>
          ),
        };
      }}
    />
  );
}
