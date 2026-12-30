import { NumberField } from "@base-ui/react/number-field";
import { MinusIcon, PlusIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { Icon } from "../icon/icon";

export type NumberInputProps = Omit<ComponentProps<typeof NumberField.Root>, "children"> & {
  placeholder?: string;
  incrementLabel?: string;
  decrementLabel?: string;
};

export function NumberInput({
  className,
  placeholder,
  incrementLabel = "Increase",
  decrementLabel = "Decrease",
  "aria-label": label,
  "aria-labelledby": labelledBy,
  "aria-describedby": description,
  ...props
}: NumberInputProps) {
  return (
    <NumberField.Root {...props} className={withClassName("rai-number-input", className)}>
      <NumberField.Group className="rai-number-group">
        <NumberField.Decrement aria-label={decrementLabel} className="rai-number-step">
          <Icon icon={MinusIcon} />
        </NumberField.Decrement>
        <NumberField.Input
          className="rai-input rai-number-value"
          placeholder={placeholder}
          aria-label={label}
          aria-labelledby={labelledBy}
          aria-describedby={description}
        />
        <NumberField.Increment aria-label={incrementLabel} className="rai-number-step">
          <Icon icon={PlusIcon} />
        </NumberField.Increment>
      </NumberField.Group>
    </NumberField.Root>
  );
}
