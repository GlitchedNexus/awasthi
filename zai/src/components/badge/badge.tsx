import type { ComponentProps } from "react";
import { withClassName } from "../../class-name";

export type BadgeProps = ComponentProps<"span"> & {
  tone?: "neutral" | "info" | "success" | "warning" | "danger";
};

export function Badge({ className, tone = "neutral", ...props }: BadgeProps) {
  return <span {...props} className={withClassName("zai-badge", className)} data-tone={tone} />;
}
