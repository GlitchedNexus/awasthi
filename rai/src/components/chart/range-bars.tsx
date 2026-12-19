import { scaleLinear } from "d3-scale";
import { ValueAxis, axisLabelWidth, fill } from "./chart";
import { axisFormatter, textWidth, type ChartColor } from "./chart-core";
import { InteractiveFigure, type FigureProps } from "./interactive-figure";

export type RangeBar = {
  label: string;
  start: number;
  end: number;
  values: number[];
  color: ChartColor;
};
type RangeProps = Pick<FigureProps, "options" | "categoryLabel" | "metrics" | "legend"> & {
  rows: RangeBar[];
  boundaries?: string[];
};

export function RangeBars({ boundaries, ...props }: RangeProps) {
  const { rows, options } = props;
  const histogram = boundaries !== undefined;
  return (
    <InteractiveFigure
      {...props}
      draw={({ width, height, textureId, active }) => {
        const low = rows.reduce((n, r) => Math.min(n, r.start, r.end), 0);
        const high = rows.reduce((n, r) => Math.max(n, r.start, r.end), 0);
        const bottom = height - (histogram ? 30 : 46);
        const scale = scaleLinear()
          .domain([low, low === high ? 1 : high])
          .nice(5)
          .range([bottom, 12]);
        const format = axisFormatter(scale.domain(), options.locale);
        const ticks = scale.ticks(5).filter((tick) => !histogram || Number.isInteger(tick));
        const left = axisLabelWidth(ticks, format);
        const step = Math.max(1, width - left - 2) / rows.length;
        const gap = histogram ? 0 : step * 0.13;
        const center = (i: number) => left + (i + 0.5) * step;
        const current = active === null ? undefined : rows[active];
        const lastEnd = [0, 0];
        const stagger = !histogram && rows.some((row) => textWidth(row.label) + 8 > step);
        const edgeWidth = Math.max(0, ...(boundaries ?? []).map(textWidth)) + 8;
        const stride = Math.max(1, Math.ceil(edgeWidth / step));
        return {
          anchor:
            current && active != null
              ? { x: center(active), y: scale(Math.max(current.start, current.end)) }
              : undefined,
          hit: (x, y) =>
            x < left || x >= left + step * rows.length || y < 0 || y > bottom
              ? null
              : Math.floor((x - left) / step),
          marks: (
            <>
              <ValueAxis
                ticks={ticks}
                scale={scale}
                orientation="horizontal"
                start={left}
                end={width - 2}
                labelAt={left - 8}
                format={format}
              />
              {boundaries?.map((edge, i) => {
                const last = boundaries.length - 1;
                if (last === 0)
                  return (
                    <text key={i} x={center(0)} y={bottom + 22} textAnchor="middle">
                      {edge}
                    </text>
                  );
                if (i !== last && (i % stride !== 0 || (i > 0 && last - i < stride))) return null;
                return (
                  <text
                    key={i}
                    x={left + i * step}
                    y={bottom + 22}
                    textAnchor={i === 0 ? "start" : i === last ? "end" : "middle"}
                  >
                    {edge}
                  </text>
                );
              })}
              {rows.map((row, i) => {
                const start = scale(row.start),
                  end = scale(row.end),
                  x = left + step * i;
                const half = textWidth(row.label) / 2;
                const line = stagger ? i % 2 : 0;
                const labelX = Math.min(width - half, Math.max(half, center(i)));
                const show = !histogram && labelX - half >= lastEnd[line]!;
                if (show) lastEnd[line] = labelX + half + 8;
                return (
                  <g key={i}>
                    <rect
                      className="rai-chart-band"
                      data-active={active === i || undefined}
                      x={x}
                      width={step}
                      y={12}
                      height={bottom - 12}
                    />
                    {!histogram && i < rows.length - 1 && (
                      <line
                        className="rai-chart-crosshair"
                        x1={x + step - gap}
                        x2={x + step + gap}
                        y1={end}
                        y2={end}
                      />
                    )}
                    <rect
                      {...fill(row.color, textureId, options.texture)}
                      x={x + gap}
                      y={Math.min(start, end)}
                      width={step - 2 * gap}
                      height={Math.abs(start - end)}
                      stroke={histogram ? "var(--rai-color-surface)" : undefined}
                      strokeWidth={Math.min(1, step * 0.15)}
                    />
                    {show && (
                      <text textAnchor="middle" x={labelX} y={bottom + 22 + line * 16}>
                        {row.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </>
          ),
        };
      }}
    />
  );
}
