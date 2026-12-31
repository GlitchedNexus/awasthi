import { Button as BaseButton } from "@base-ui/react/button";
import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";

export type ButtonProps = ComponentProps<typeof BaseButton> & {
  variant?: "primary" | "secondary" | "danger";
  size?: "sm" | "md" | "lg";
};

export function Button({ className, variant = "primary", size = "md", ...props }: ButtonProps) {
  return (
    <BaseButton
      {...props}
      className={withClassName("rai-button", className)}
      data-variant={variant}
      data-size={size}
    />
  );
}
