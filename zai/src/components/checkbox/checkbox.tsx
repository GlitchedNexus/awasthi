import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import type { ComponentProps } from "react";
import { CheckIcon, MinusIcon } from "lucide-react";
import { withClassName } from "../../class-name";
import { Icon } from "../icon/icon";

export type CheckboxProps = Omit<ComponentProps<typeof BaseCheckbox.Root>, "children">;

export function Checkbox({ className, ...props }: CheckboxProps) {
  return (
    <BaseCheckbox.Root {...props} className={withClassName("zai-checkbox", className)}>
      <BaseCheckbox.Indicator className="zai-checkbox-indicator">
        <Icon icon={CheckIcon} className="zai-checkbox-check" />
        <Icon icon={MinusIcon} className="zai-checkbox-dash" />
      </BaseCheckbox.Indicator>
    </BaseCheckbox.Root>
  );
}
