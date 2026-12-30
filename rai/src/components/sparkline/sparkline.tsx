import { scaleLinear } from "d3-scale";
import { line } from "d3-shape";
import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";

export type SparklineProps = Omit<ComponentProps<"span">, "children"> & {
  /** Values in time order. Null leaves a gap. */
  values: readonly (number | null)[];
  /**
   * Describes the trend, such as "Up from 120 to 184 over 12 weeks". Without it the sparkline
   * is decorative, so state the trend in nearby text.
   */
  label?: string;
  /** Height in pixels. The width follows the container. */
  height?: number;
};

const VIEW_WIDTH = 100;

/**
 * A word-sized trend line without axes. The line uses the de-emphasis gray and the latest
 * value is marked in the first chart color.
 */
export function Sparkline({
  values,
  label,
  height = 32,
  className,
  style,
  ...props
}: SparklineProps) {
  const defined = values.filter((value): value is number => value != null);
  const [low, high] = defined.length ? [Math.min(...defined), Math.max(...defined)] : [0, 1];
  const pad = 5;
  const x = scaleLinear()
    .domain([0, Math.max(values.length - 1, 1)])
    .range([0, VIEW_WIDTH]);
  const y = scaleLinear()
    .domain(low === high ? [low - 1, high + 1] : [low, high])
    .range([height - pad, pad]);
  const path =
    line<number | null>()
      .defined((value) => value != null)
      .x((_, index) => x(index))
      .y((value) => y(value ?? 0))(values) ?? "";
  let last = values.length - 1;
  while (last >= 0 && values[last] == null) last--;

  return (
    <span
      {...props}
      className={withClassName("rai-sparkline", className)}
      style={{ ...style, blockSize: height }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <svg
        viewBox={`0 0 ${VIEW_WIDTH} ${height}`}
        preserveAspectRatio="none"
        width="100%"
        height={height}
      >
        <path d={path} />
      </svg>
      {last >= 0 && (
        <span
          className="rai-sparkline-dot"
          style={{ left: `${(x(last) / VIEW_WIDTH) * 100}%`, top: y(values[last] ?? 0) }}
        />
      )}
    </span>
  );
}
