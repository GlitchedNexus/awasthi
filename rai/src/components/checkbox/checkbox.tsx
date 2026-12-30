import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import type { ComponentProps } from "react";
import { CheckIcon, MinusIcon } from "lucide-react";
import { withClassName } from "../../internal/utils/class-name";
import { Icon } from "../icon/icon";

export type CheckboxProps = Omit<ComponentProps<typeof BaseCheckbox.Root>, "children">;

export function Checkbox({ className, ...props }: CheckboxProps) {
  return (
    <BaseCheckbox.Root {...props} className={withClassName("rai-checkbox", className)}>
      <BaseCheckbox.Indicator className="rai-checkbox-indicator">
        <Icon icon={CheckIcon} className="rai-checkbox-check" />
        <Icon icon={MinusIcon} className="rai-checkbox-dash" />
      </BaseCheckbox.Indicator>
    </BaseCheckbox.Root>
  );
}
