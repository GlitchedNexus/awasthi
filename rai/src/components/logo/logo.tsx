import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";
import lattice from "../../brand/lattice.json";

export type LogoProps = Omit<ComponentProps<"svg">, "children"> & {
  label?: string;
  size?: number;
};
export function Logo({ label, size = 32, className, ...props }: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="currentColor"
      focusable="false"
      {...props}
      className={withClassName("rai-logo", className)}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      <path d={lattice.path} />
    </svg>
  );
}
