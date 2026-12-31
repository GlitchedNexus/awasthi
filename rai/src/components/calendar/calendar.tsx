import { DayPicker, labelDayButton, type DayPickerProps } from "react-day-picker";
import { withClassName } from "../../internal/utils/class-name";
export type CalendarProps = DayPickerProps;

export function Calendar({ className, labels, ...props }: CalendarProps) {
  return (
    <DayPicker
      {...props}
      className={withClassName("rai-calendar", className)}
      labels={{
        // Keep the visible day number as a standalone word in the accessible name.
        labelDayButton: (...args) =>
          labelDayButton(...args).replace(/\b(\d{1,2})(?:st|nd|rd|th)\b/g, "$1"),
        ...labels,
      }}
    />
  );
}
