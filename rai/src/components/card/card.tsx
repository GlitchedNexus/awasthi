import type { ComponentProps } from "react";
import { withClassName } from "../../class-name";
export type CardProps = ComponentProps<"div"> & { variant?: "outlined" | "filled" | "raised" };
export function Card({ variant = "outlined", className, ...props }: CardProps) {
  return <div {...props} data-variant={variant} className={withClassName("rai-card", className)} />;
}
