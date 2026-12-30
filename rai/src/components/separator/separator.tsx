import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { Separator as BaseSeparator } from "@base-ui/react/separator";
export type SeparatorProps = ComponentProps<typeof BaseSeparator>;
export function Separator({ className, ...props }: SeparatorProps) {
  return <BaseSeparator {...props} className={withClassName("rai-separator", className)} />;
}
