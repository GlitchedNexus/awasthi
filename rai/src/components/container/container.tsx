import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";

export type ContainerProps = ComponentProps<"div"> & { fluid?: boolean };

export function Container({ fluid = false, className, ...props }: ContainerProps) {
  return (
    <div
      {...props}
      data-fluid={fluid || undefined}
      className={withClassName("rai-container", className)}
    />
  );
}
