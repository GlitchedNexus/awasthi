import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { OTPField } from "@base-ui/react/otp-field";

export type PinInputProps = Omit<ComponentProps<typeof OTPField.Root>, "children" | "length"> & {
  length?: number;
};
export function PinInput({ length = 6, className, ...props }: PinInputProps) {
  return (
    <OTPField.Root {...props} length={length} className={withClassName("rai-pin-input", className)}>
      {Array.from({ length }, (_, index) => (
        <OTPField.Input key={index} className="rai-input rai-pin-slot" />
      ))}
    </OTPField.Root>
  );
}
