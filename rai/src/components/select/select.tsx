import { Select } from "@base-ui/react/select";
import type { ComponentProps } from "react";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { withClassName } from "../../internal/utils/class-name";
import { Icon } from "../icon/icon";

export const SelectRoot = Select.Root;

type SelectTriggerProps = Omit<ComponentProps<typeof Select.Trigger>, "children"> & {
  placeholder?: ComponentProps<typeof Select.Value>["placeholder"];
};

export function SelectTrigger({ className, placeholder, ...props }: SelectTriggerProps) {
  return (
    <Select.Trigger {...props} className={withClassName("rai-select-trigger", className)}>
      <Select.Value className="rai-select-value" placeholder={placeholder} />
      <Select.Icon className="rai-select-icon">
        <Icon icon={ChevronDownIcon} />
      </Select.Icon>
    </Select.Trigger>
  );
}

type SelectContentProps = ComponentProps<typeof Select.Popup> & {
  positionerProps?: Omit<ComponentProps<typeof Select.Positioner>, "children">;
};

export function SelectContent({
  children,
  className,
  positionerProps,
  ...props
}: SelectContentProps) {
  return (
    <Select.Portal>
      <Select.Positioner
        alignItemWithTrigger={false}
        sideOffset={4}
        {...positionerProps}
        className={withClassName("rai-select-positioner", positionerProps?.className)}
      >
        <Select.Popup {...props} className={withClassName("rai-select-popup", className)}>
          <Select.List className="rai-select-list">{children}</Select.List>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  );
}

export function SelectItem({ children, className, ...props }: ComponentProps<typeof Select.Item>) {
  return (
    <Select.Item {...props} className={withClassName("rai-select-item", className)}>
      <Select.ItemIndicator className="rai-select-indicator">
        <Icon icon={CheckIcon} />
      </Select.ItemIndicator>
      <Select.ItemText>{children}</Select.ItemText>
    </Select.Item>
  );
}
