import { Input, type InputProps } from "../input/input";
import { withClassName } from "../../internal/utils/class-name";
export type DatePickerProps = Omit<InputProps, "type">;
export function DatePicker({ className, ...props }: DatePickerProps) {
  return <Input {...props} type="date" className={withClassName("rai-date-picker", className)} />;
}
