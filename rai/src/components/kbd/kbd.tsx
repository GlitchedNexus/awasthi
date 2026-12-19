import type { ComponentProps } from "react";
import { withClassName } from "../../class-name";
export type KbdProps = ComponentProps<"kbd">;
export function Kbd({ className, ...props }: KbdProps) {
  return <kbd {...props} className={withClassName("rai-kbd", className)} />;
}
