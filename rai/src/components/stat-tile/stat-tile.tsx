import { ArrowDownRightIcon, ArrowUpRightIcon, MinusIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { Icon } from "../icon/icon";
import { Sparkline } from "../sparkline/sparkline";

export type StatTileDelta = {
  /** The signed change. With `format: { style: "percent" }`, 0.12 reads as +12%. */
  value: number;
  /** The period compared against, such as "vs last week". */
  label: string;
  format?: Intl.NumberFormatOptions;
  /** Which direction is good news. Defaults to "up"; "neither" keeps the delta neutral. */
  goodWhen?: "up" | "down" | "neither";
};

export type StatTileProps = Omit<ComponentProps<"div">, "children"> & {
  /** Sentence case, without a trailing colon. */
  label: string;
  /** Numbers of 10,000 or more turn compact (12.9K) unless `format` says otherwise. */
  value: number | string;
  format?: Intl.NumberFormatOptions;
  locale?: string;
  delta?: StatTileDelta;
  /** Recent values, oldest first, drawn as a sparkline. */
  trend?: readonly (number | null)[];
  /** Describes the trend for screen readers. Without it the sparkline is decorative. */
  trendLabel?: string;
  /** "hero" is the one figure a view leads with. */
  size?: "md" | "hero";
};

export function StatTile({
  label,
  value,
  format,
  locale,
  delta,
  trend,
  trendLabel,
  size = "md",
  className,
  ...props
}: StatTileProps) {
  const display =
    typeof value === "number"
      ? new Intl.NumberFormat(locale, {
          maximumFractionDigits: 1,
          ...(Math.abs(value) >= 10_000 ? { notation: "compact" } : {}),
          ...format,
        }).format(value)
      : value;
  const direction = delta ? Math.sign(delta.value) : 0;
  const goodWhen = delta?.goodWhen ?? "up";
  const tone =
    !delta || direction === 0 || goodWhen === "neither"
      ? "neutral"
      : direction > 0 === (goodWhen === "up")
        ? "good"
        : "bad";

  return (
    <div {...props} className={withClassName("rai-stat", className)} data-size={size}>
      <dl>
        <dt className="rai-stat-label">{label}</dt>
        <dd className="rai-stat-value">{display}</dd>
        {delta && (
          <dd className="rai-stat-delta" data-tone={tone}>
            <Icon
              icon={
                direction > 0 ? ArrowUpRightIcon : direction < 0 ? ArrowDownRightIcon : MinusIcon
              }
            />
            <span>
              {new Intl.NumberFormat(locale, {
                maximumFractionDigits: 1,
                signDisplay: "exceptZero",
                ...delta.format,
              }).format(delta.value)}
            </span>
            <span className="rai-stat-period">{delta.label}</span>
          </dd>
        )}
      </dl>
      {trend && <Sparkline values={trend} label={trendLabel} />}
    </div>
  );
}
