import { Input as BaseInput } from "@base-ui/react/input";
import type { ComponentProps } from "react";
import { withClassName } from "../../class-name";

export type InputProps = ComponentProps<typeof BaseInput>;

export function Input({ className, ...props }: InputProps) {
  return <BaseInput {...props} className={withClassName("zai-input", className)} />;
}
