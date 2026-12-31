import { useState, type ComponentProps } from "react";
import { rangeContainsModifiers, type DateRange, type Matcher } from "react-day-picker";
import { Calendar } from "../calendar/calendar";
import {
  PopoverRoot,
  PopoverTrigger,
  PopoverContent,
  PopoverTitle,
  PopoverClose,
} from "../popover/popover";
import { Button } from "../button/button";
import { withClassName } from "../../internal/utils/class-name";

export type DateRangePickerProps = {
  label: string;
  locale?: ComponentProps<typeof Calendar>["locale"];
  dir?: "ltr" | "rtl";
  labels?: { placeholder?: string; apply?: string; clear?: string; cancel?: string };
  value?: DateRange | null;
  defaultValue?: DateRange;
  onValueChange?: (range: DateRange | null) => void;
  defaultMonth?: Date;
  disabled?: boolean;
  disabledDays?: Matcher | Matcher[];
  triggerProps?: Omit<ComponentProps<typeof Button>, "children">;
};
export type { DateRange };
export function DateRangePicker({
  label,
  locale,
  dir,
  labels,
  value,
  defaultValue,
  onValueChange,
  disabled,
  disabledDays,
  defaultMonth,
  triggerProps,
}: DateRangePickerProps) {
  const [internal, setInternal] = useState<DateRange | null>(defaultValue ?? null);
  const current = value === undefined ? internal : value;
  const [draft, setDraft] = useState<DateRange>();
  const [open, setOpen] = useState(false);
  const unavailable = disabled || triggerProps?.disabled;
  if (unavailable && open) setOpen(false);

  // Availability can change after DayPicker accepted a draft, including its interior days.
  const canApply =
    open &&
    !unavailable &&
    draft?.from &&
    draft.to &&
    !rangeContainsModifiers({ from: draft.from, to: draft.to }, disabledDays ?? false);

  function commit(range: DateRange | null) {
    if (unavailable) return;
    if (value === undefined) setInternal(range);
    onValueChange?.(range);
    setOpen(false);
  }
  const format = new Intl.DateTimeFormat(locale?.code ?? "en-US", { dateStyle: "medium" });
  return (
    <PopoverRoot
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft(current ?? undefined);
        setOpen(next);
      }}
    >
      <PopoverTrigger
        disabled={unavailable}
        render={
          <Button
            dir={dir}
            variant="secondary"
            {...triggerProps}
            className={withClassName("rai-range-trigger", triggerProps?.className)}
            disabled={unavailable}
          />
        }
      >
        {label}{" "}
        <span>
          {current?.from && current.to
            ? format.formatRange(current.from, current.to)
            : (labels?.placeholder ?? "Select dates")}
        </span>
      </PopoverTrigger>
      <PopoverContent dir={dir} className="rai-range-popup">
        <PopoverTitle>{label}</PopoverTitle>
        <Calendar
          mode="range"
          locale={locale}
          dir={dir}
          resetOnSelect
          defaultMonth={current?.from ?? defaultMonth}
          selected={draft}
          onSelect={setDraft}
          disabled={disabledDays}
          excludeDisabled
        />
        <div className="rai-range-actions">
          <Button
            size="sm"
            disabled={!canApply}
            onClick={() => {
              if (canApply) commit(draft);
            }}
          >
            {labels?.apply ?? "Apply"}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => commit(null)}>
            {labels?.clear ?? "Clear"}
          </Button>
          <PopoverClose render={<Button size="sm" variant="secondary" />}>
            {labels?.cancel ?? "Cancel"}
          </PopoverClose>
        </div>
      </PopoverContent>
    </PopoverRoot>
  );
}
