import { Meter as BaseMeter } from "@base-ui/react/meter";
import { CircleAlertIcon, TriangleAlertIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { Icon } from "../icon/icon";

export type MeterProps = Omit<ComponentProps<typeof BaseMeter.Root>, "children"> & {
  label: string;
  /** From this value up, the fill turns to the warning color and the status shows. */
  warningAt?: number;
  /** From this value up, the fill turns to the critical color and the status shows. */
  criticalAt?: number;
  /** Words shown with the icon when a threshold is reached. */
  statusLabels?: { warning?: string; critical?: string };
};

/**
 * A measurement within a known range, such as quota used. The fill carries severity; the track
 * is a light step of the same color, so the state reads across the whole bar. Severity always
 * shows as an icon and a word, never color alone.
 */
export function Meter({
  label,
  value,
  warningAt,
  criticalAt,
  statusLabels,
  getAriaValueText,
  className,
  ...props
}: MeterProps) {
  const status =
    criticalAt != null && value >= criticalAt
      ? "critical"
      : warningAt != null && value >= warningAt
        ? "warning"
        : "normal";
  const words = {
    warning: statusLabels?.warning ?? "Near limit",
    critical: statusLabels?.critical ?? "At limit",
  };
  return (
    <BaseMeter.Root
      {...props}
      value={value}
      className={withClassName("rai-meter", className)}
      data-status={status}
      getAriaValueText={
        getAriaValueText ??
        ((formatted) => (status === "normal" ? formatted : `${formatted}, ${words[status]}`))
      }
    >
      <BaseMeter.Label className="rai-meter-label">{label}</BaseMeter.Label>
      <span className="rai-meter-reading">
        {status !== "normal" && (
          <span className="rai-meter-status">
            <Icon icon={status === "critical" ? CircleAlertIcon : TriangleAlertIcon} />
            {words[status]}
          </span>
        )}
        <BaseMeter.Value className="rai-metadata" />
      </span>
      <BaseMeter.Track className="rai-meter-track">
        <BaseMeter.Indicator className="rai-meter-indicator" />
      </BaseMeter.Track>
    </BaseMeter.Root>
  );
}
