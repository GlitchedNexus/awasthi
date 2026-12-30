import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { Icon, type LucideIcon } from "../icon/icon";

export type BadgeProps = ComponentProps<"span"> & {
  tone?: "neutral" | "info" | "success" | "warning" | "danger";
  /**
   * A decorative icon before the text. Pair a tone with an icon so the state never depends on
   * color alone.
   */
  icon?: LucideIcon;
};

export function Badge({ className, tone = "neutral", icon, children, ...props }: BadgeProps) {
  return (
    <span {...props} className={withClassName("rai-badge", className)} data-tone={tone}>
      {icon && <Icon icon={icon} />}
      {children}
    </span>
  );
}
