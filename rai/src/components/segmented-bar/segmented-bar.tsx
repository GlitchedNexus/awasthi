import { useId, type ComponentProps, type CSSProperties } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { ChartLegend, ChartTooltip, defaultHint } from "../chart/chart";
import {
  chartColor,
  chartInk,
  numberFormatter,
  textWidth,
  useChartCursor,
  useElementWidth,
  type ChartColor,
} from "../chart/chart-core";

export type SegmentedBarPart = {
  id: string;
  label: string;
  value: number;
  /** Pin the part to a color slot. Without it, parts take slots in array order. */
  color?: ChartColor;
};

export type SegmentedBarProps = Omit<ComponentProps<"div">, "children"> & {
  /** Names the whole, such as "Storage by file type". */
  label: string;
  parts: readonly SegmentedBarPart[];
  /** "thin" sits beside figures and prints nothing; "tall" prints each part's share where it fits. */
  size?: "thin" | "tall";
  /** What a tall bar prints inside each part. */
  show?: "share" | "value";
  formatValue?: (value: number) => string;
  locale?: string;
  /** Hatch the parts, for print or readers who need more than color. */
  texture?: boolean;
  keyboardHint?: string;
};

const GAP = 2;
const slot = (color: ChartColor) => (color === "other" ? 9 : color);

/** One whole split into parts, sized by value. */
export function SegmentedBar({
  label,
  parts,
  size = "thin",
  show = "share",
  formatValue,
  locale,
  texture = false,
  keyboardHint = defaultHint,
  className,
  ...props
}: SegmentedBarProps) {
  const [measure, width] = useElementWidth<HTMLDivElement>(480);
  const visible = parts
    .map((part, index) => ({ ...part, color: part.color ?? ((index + 1) as ChartColor) }))
    .filter((part) => part.value > 0);
  const cursor = useChartCursor(visible.length);
  const format = formatValue ?? numberFormatter(locale, { notation: "compact" });
  const share = numberFormatter(locale, { style: "percent", maximumFractionDigits: 0 });
  const total = visible.reduce((sum, part) => sum + part.value, 0);
  const room = width - GAP * Math.max(visible.length - 1, 0);
  const hintId = useId();
  const summaryId = useId();

  const starts = visible.map((_, index) =>
    visible.slice(0, index).reduce((sum, part) => sum + (total ? part.value / total : 0), 0),
  );
  const blocks = visible.map((part, index) => {
    const fraction = total ? part.value / total : 0;
    const text = show === "share" ? share(fraction) : format(part.value);
    const fits = size === "tall" && textWidth(text) + 12 <= fraction * room;
    const describe = `${part.label} ${format(part.value)} (${share(fraction)})`;
    return { ...part, fraction, start: starts[index] ?? 0, text, fits, describe };
  });
  const active = cursor.active == null ? undefined : blocks[cursor.active];

  return (
    <div {...props} className={withClassName("rai-segmented", className)} data-size={size}>
      <div
        {...cursor.plotProps}
        ref={measure}
        // The bar is no form fieldset; role="group" names it without adding a landmark.
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
        role="group"
        aria-label={label}
        aria-describedby={`${summaryId} ${hintId}`}
        className="rai-segmented-bar"
      >
        {blocks.map((block, index) => (
          <div
            key={block.id}
            className="rai-segmented-part"
            data-active={cursor.active === index || undefined}
            data-texture={texture || undefined}
            onPointerEnter={() => cursor.setActive(index)}
            style={
              {
                flexGrow: block.value,
                "--rai-segment-fill": chartColor(block.color),
                "--rai-segment-ink": chartInk(block.color),
                "--rai-segment-angle": `${slot(block.color) % 2 ? 45 : 135}deg`,
                "--rai-segment-spacing": `${[4, 6, 8, 10][Math.floor((slot(block.color) - 1) / 2) % 4]}px`,
              } as CSSProperties
            }
          >
            {block.fits && <span aria-hidden="true">{block.text}</span>}
          </div>
        ))}
        {active && (
          <ChartTooltip
            x={(active.start + active.fraction / 2) * width}
            y={size === "tall" ? 32 : 12}
            width={width}
            title={active.label}
            rows={[
              {
                id: "value",
                label: total ? share(active.fraction) : "",
                value: format(active.value),
                color: active.color,
              },
            ]}
          />
        )}
      </div>
      <span id={summaryId} hidden>
        {blocks.map((block) => block.describe).join(", ")}
      </span>
      <span id={hintId} hidden>
        {keyboardHint}
      </span>
      <div className="rai-chart-announcement" aria-live="polite">
        {active?.describe ?? ""}
      </div>
      <ChartLegend
        items={blocks.map((block) => ({
          id: block.id,
          label: block.label,
          color: block.color,
          // A thin bar prints no numbers, and a tall bar's narrow parts print none either.
          detail: block.fits ? undefined : `${format(block.value)} · ${share(block.fraction)}`,
        }))}
      />
    </div>
  );
}
