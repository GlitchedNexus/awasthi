import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";
export type StackProps = ComponentProps<"div"> & {
  direction?: "row" | "column";
  gap?: 0 | 1 | 2 | 3 | 4 | 6 | 8;
  align?: "start" | "center" | "end" | "stretch" | "baseline";
  wrap?: boolean;
};
export function Stack({
  direction = "column",
  gap = 3,
  align = "stretch",
  wrap = false,
  className,
  style,
  ...props
}: StackProps) {
  return (
    <div
      {...props}
      className={withClassName("rai-stack", className)}
      style={{
        flexDirection: direction,
        alignItems: align,
        flexWrap: wrap ? "wrap" : "nowrap",
        gap: `calc(var(--rai-space) * ${gap})`,
        ...style,
      }}
    />
  );
}
