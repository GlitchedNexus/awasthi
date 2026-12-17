import { Input, type InputProps } from "../input/input";
import { withClassName } from "../../class-name";
export type DatePickerProps = Omit<InputProps, "type">;
export function DatePicker({ className, ...props }: DatePickerProps) {
  return <Input {...props} type="date" className={withClassName("zai-date-picker", className)} />;
}
