import { useState, type ComponentProps } from "react";
import type { DateRange, Matcher } from "react-day-picker";
import { Calendar } from "../calendar/calendar";
import {
  PopoverRoot,
  PopoverTrigger,
  PopoverContent,
  PopoverTitle,
  PopoverClose,
} from "../popover/popover";
import { Button } from "../button/button";
import { withClassName } from "../../class-name";

export type DateRangePickerProps = {
  label: string;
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
  function commit(range: DateRange | null) {
    if (value === undefined) setInternal(range);
    onValueChange?.(range);
    setOpen(false);
  }
  const format = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });
  return (
    <PopoverRoot
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft(current ?? undefined);
        setOpen(next);
      }}
    >
      <PopoverTrigger
        render={
          <Button
            variant="secondary"
            {...triggerProps}
            className={withClassName("zai-range-trigger", triggerProps?.className)}
            disabled={disabled}
          />
        }
      >
        {label}
        <span>
          {current?.from && current.to
            ? format.formatRange(current.from, current.to)
            : "Select dates"}
        </span>
      </PopoverTrigger>
      <PopoverContent className="zai-range-popup">
        <PopoverTitle>{label}</PopoverTitle>
        <Calendar
          mode="range"
          resetOnSelect
          defaultMonth={current?.from ?? defaultMonth}
          selected={draft}
          onSelect={setDraft}
          disabled={disabledDays}
          excludeDisabled
        />
        <div className="zai-range-actions">
          <Button
            size="sm"
            disabled={!draft?.from || !draft.to}
            onClick={() => {
              if (draft?.to) commit(draft);
            }}
          >
            Apply
          </Button>
          <Button size="sm" variant="secondary" onClick={() => commit(null)}>
            Clear
          </Button>
          <PopoverClose render={<Button size="sm" variant="secondary" />}>Cancel</PopoverClose>
        </div>
      </PopoverContent>
    </PopoverRoot>
  );
}
