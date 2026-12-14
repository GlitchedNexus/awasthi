import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import type { ComponentProps } from "react";
import { withClassName } from "../../class-name";

export type CheckboxProps = Omit<ComponentProps<typeof BaseCheckbox.Root>, "children">;

export function Checkbox({ className, ...props }: CheckboxProps) {
  return (
    <BaseCheckbox.Root {...props} className={withClassName("zai-checkbox", className)}>
      <BaseCheckbox.Indicator className="zai-checkbox-indicator" />
    </BaseCheckbox.Root>
  );
}
