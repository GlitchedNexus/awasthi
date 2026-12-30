import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";
export type GridProps = ComponentProps<"div"> & {
  /** Minimum track width before wrapping, in CSS length units. */
  minWidth?: string;
  gap?: 0 | 1 | 2 | 3 | 4 | 6 | 8;
};
export function Grid({ minWidth = "16rem", gap = 4, className, style, ...props }: GridProps) {
  return (
    <div
      {...props}
      className={withClassName("rai-grid", className)}
      style={{
        gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${minWidth}), 1fr))`,
        gap: `calc(var(--rai-space) * ${gap})`,
        ...style,
      }}
    />
  );
}
