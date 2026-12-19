import { scaleLinear } from "d3-scale";
import { ValueAxis, axisLabelWidth, fill } from "../chart/chart";
import { axisFormatter, numberFormatter, type ChartColor } from "../chart/chart-core";
import { InteractiveFigure, type FigureOptions } from "../chart/interactive-figure";

export type ScatterChartProps<Datum> = FigureOptions & {
  data: readonly Datum[];
  category: (datum: Datum) => string;
  categoryLabel?: string;
  x: (datum: Datum) => number | null | undefined;
  y: (datum: Datum) => number | null | undefined;
  xLabel: string;
  yLabel: string;
  color?: ChartColor;
  formatX?: (value: number) => string;
  formatY?: (value: number) => string;
};

function extent(values: number[]) {
  let low = Infinity,
    high = -Infinity;
  for (const value of values) {
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  const margin = low === high ? Math.abs(low) * 0.1 || 1 : (high - low) * 0.06;
  return [
    low > 0 ? Math.max(0, low - margin) : low - margin,
    high < 0 ? Math.min(0, high + margin) : high + margin,
  ];
}

export function ScatterChart<Datum>(props: ScatterChartProps<Datum>) {
  const {
    data,
    x,
    y,
    category,
    categoryLabel = "Point",
    xLabel,
    yLabel,
    color = 1,
    locale,
  } = props;
  const rows = data.flatMap((datum) => {
    const a = x(datum),
      b = y(datum);
    return a != null && b != null && Number.isFinite(a) && Number.isFinite(b)
      ? [{ label: category(datum), a, b, color, values: [a, b] }]
      : [];
  });
  return (
    <InteractiveFigure
      options={props}
      categoryLabel={categoryLabel}
      rows={rows}
      metrics={[
        { label: xLabel, format: props.formatX ?? numberFormatter(locale) },
        { label: yLabel, format: props.formatY ?? numberFormatter(locale) },
      ]}
      draw={({ width, height, textureId, active }) => {
        const xs = scaleLinear()
          .domain(extent(rows.map((r) => r.a)))
          .nice(5);
        const ys = scaleLinear()
          .domain(extent(rows.map((r) => r.b)))
          .nice(5);
        const fx = props.formatX ?? axisFormatter(xs.domain(), locale);
        const fy = props.formatY ?? axisFormatter(ys.domain(), locale);
        const yt = ys.ticks(5);
        const left = axisLabelWidth(yt, fy) + 20,
          right = Math.max(left + 1, width - axisLabelWidth(xs.domain(), fx) / 2);
        const bottom = height - 46;
        xs.range([left, right]);
        ys.range([bottom, 12]);
        const xt = xs.ticks(
          Math.max(2, Math.floor((right - left) / (axisLabelWidth(xs.domain(), fx) + 18))),
        );
        const points = rows.map((r) => ({ x: xs(r.a), y: ys(r.b) }));
        return {
          anchor: active === null ? undefined : points[active],
          hit: (px, py) => {
            let best = 18,
              index = null;
            for (const [i, point] of points.entries()) {
              const distance = Math.hypot(px - point.x, py - point.y);
              if (distance < best) {
                best = distance;
                index = i;
              }
            }
            return index;
          },
          marks: (
            <>
              <ValueAxis
                ticks={yt}
                scale={ys}
                orientation="horizontal"
                start={left}
                end={right}
                labelAt={left - 8}
                format={fy}
              />
              <ValueAxis
                ticks={xt}
                scale={xs}
                orientation="vertical"
                start={12}
                end={bottom}
                labelAt={bottom + 18}
                format={fx}
              />
              <text x={(left + right) / 2} y={height - 4} textAnchor="middle">
                {xLabel}
              </text>
              <text
                transform={`translate(11 ${(bottom + 12) / 2}) rotate(-90)`}
                textAnchor="middle"
              >
                {yLabel}
              </text>
              {points.map((point, index) => (
                <circle
                  key={index}
                  cx={point.x}
                  cy={point.y}
                  r={active === index ? 7 : 5}
                  {...fill(color, textureId, props.texture)}
                  stroke="var(--rai-color-surface)"
                  strokeWidth={1.5}
                />
              ))}
            </>
          ),
        };
      }}
    />
  );
}
