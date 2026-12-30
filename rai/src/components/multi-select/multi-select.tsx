import { Select } from "@base-ui/react/select";
import { SelectTrigger, SelectContent, SelectItem } from "../select/select";
import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";
export type MultiSelectProps = Omit<
  Select.Root.Props<string, true>,
  "multiple" | "items" | "children"
> & {
  options: readonly { label: string; value: string; disabled?: boolean }[];
  triggerProps?: Omit<ComponentProps<typeof SelectTrigger>, "placeholder">;
  placeholder?: string;
};
export function MultiSelect({
  options,
  placeholder = "Select options",
  triggerProps,
  ...props
}: MultiSelectProps) {
  return (
    <Select.Root {...props} multiple items={options}>
      <SelectTrigger
        {...triggerProps}
        className={withClassName("rai-multi-select", triggerProps?.className)}
        placeholder={placeholder}
      />
      <SelectContent className="rai-multi-select-popup">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select.Root>
  );
}
