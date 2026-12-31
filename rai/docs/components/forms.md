# Forms and validation

[Rai documentation](../README.md)

## Form controls

Use `FieldRoot` and `FieldLabel` for each text control. `Textarea` accepts native textarea props, including `rows`, `maxLength` and a ref to the textarea. Like `Input`, it supports `onValueChange` and field validation. Pair errors with `FieldError` so the message is available to screen readers.

Use `Switch` for an on/off setting and `RadioGroup` for mutually exclusive choices. Give the group a visible label via `aria-labelledby` or an accessible name via `aria-label`. Give every switch and radio its own label. Use unique IDs when a form appears more than once. Set `name` on the group and provide a distinct `value` for each radio.

```tsx
import { FieldLabel, FieldRoot, Radio, RadioGroup, Switch, Textarea } from "@glitchednexus/rai";

export function ProjectSettings() {
  return (
    <>
      <FieldRoot>
        <FieldLabel>Summary</FieldLabel>
        <Textarea name="summary" rows={3} />
      </FieldRoot>
      <label htmlFor="sync">
        <Switch id="sync" name="sync" /> Sync automatically
      </label>
      <span id="visibility">Project visibility</span>
      <RadioGroup aria-labelledby="visibility" name="visibility" defaultValue="private">
        <label htmlFor="private">
          <Radio id="private" value="private" /> Private
        </label>
        <label htmlFor="team">
          <Radio id="team" value="team" /> Team members
        </label>
      </RadioGroup>
    </>
  );
}
```

### Search, numeric values and toggles

Open **Patterns → Search and filtering → Asset Library** to combine a query with file type filters. **Patterns → Settings → Typography** pairs precise numeric entry and a stepped slider with a live preview.

- Give `SearchInput` a visible `FieldLabel`. It preserves native search semantics and the input ref. Keep filtering, fetching and debouncing in the app.
- Pair `NumberInput` with a `FieldLabel`. Use `min`, `max` and `step` for bounds and increments. `onValueChange` receives a number or `null` when cleared. Use `incrementLabel` and `decrementLabel` to distinguish multiple steppers.
- Give `ToggleGroup` an accessible name and each `ToggleGroupItem` a unique value. Both single and multiple selection use arrays. Single selection permits clearing. Use a radio group for a required form choice. Arrow keys move focus and Space toggles the focused item.
- Give `Slider` a visible `label`. Pass a number for a single handle or an ordered pair for a range. Use `getThumbLabel` to customize handle names. Use `onValueChange` for live updates and `onValueCommitted` for work that should wait until editing ends.

```tsx
import {
  FieldLabel,
  FieldRoot,
  NumberInput,
  SearchInput,
  Slider,
  ToggleGroup,
  ToggleGroupItem,
} from "@glitchednexus/rai";

export function AssetControls() {
  return (
    <>
      <FieldRoot>
        <FieldLabel>Search assets</FieldLabel>
        <SearchInput name="query" placeholder="Title or ID" />
      </FieldRoot>
      <ToggleGroup aria-label="Formats" multiple defaultValue={["svg"]}>
        <ToggleGroupItem value="svg">SVG</ToggleGroupItem>
        <ToggleGroupItem value="png">PNG</ToggleGroupItem>
      </ToggleGroup>
      <FieldRoot>
        <FieldLabel>Copies</FieldLabel>
        <NumberInput name="copies" min={1} max={10} defaultValue={1} />
      </FieldRoot>
      <Slider label="Width (px)" min={100} max={2000} step={100} defaultValue={[400, 1200]} />
    </>
  );
}
```

### Calendar and range selection

`Calendar` uses React DayPicker. Choose `mode="single"`, `"multiple"` or `"range"`. Use local calendar dates, and set `defaultMonth` for a predictable starting view. Pass `disabled` to exclude dates. Give the calendar a name with `aria-label`. Supply `selected` and `onSelect` together for controlled selection. Arrow keys move between available days across month boundaries. Enter selects the focused day.

Pass a calendar locale object to `DateRangePicker` to localize month names and the formatted range. Set `dir="rtl"` for right-to-left content and supply `labels` for `placeholder`, `apply`, `clear` and `cancel`. See **Date Range Picker → Right To Left**.

`DateRangePicker` opens a calendar from a labelled button. Choose the first and last dates, then press **Apply**. **Clear** commits `null`. Escape or **Cancel** discards the draft. Pass `disabledDays` to block dates and ranges across them. Use `value` and `onValueChange` for controlled selections. With a controlled picker, update `value` in response to the callback, including `null` when clearing. The consuming app decides how to serialize the dates.

Setting either `disabled` or `triggerProps.disabled` closes the picker without applying edits. If availability changes while the picker is open, **Apply** stays disabled for ranges that include a blocked date. The committed value remains visible until the app changes it or the user clears it.

```tsx
import { Calendar, DateRangePicker } from "@glitchednexus/rai";

<>
  <Calendar mode="single" aria-label="Delivery day" disabled={{ dayOfWeek: [0, 6] }} />
  <DateRangePicker label="Report dates" defaultMonth={new Date(2026, 9, 1)} />
</>;
```

### Interactive setup

Open **Patterns → Channel setup → Overview** to try the four controls together. Select channels, review the choices and return to the completed step to edit them.

- Give each `AccordionItem` a stable `value`. Match `headingLevel` on its trigger to the surrounding outline. The root accepts an array of open values, even in single-panel mode. Enable `multiple` to keep several panels open.
- Use a `Banner` for a persistent page message. Danger messages announce urgently. Provide an `action` for the relevant task, and `onDismiss` to show the close button. The parent removes the banner and moves focus to the next useful control. Translate the close button with `dismissLabel`.
- Keep the `MultiSelect` value in the parent to preserve choices when switching steps. Use `value` and `onValueChange` for a controlled selection, or `defaultValue` for an initial one.
- After a step change, focus the new content heading so keyboard users can continue from there. Omit `onStepChange` for a read-only progress indicator.

### Membership and navigation controls

- Use `FieldRoot` and `FieldLabel` around `MultiSelect`, `PasswordInput` and `PinInput`. Use `FieldError` for validation. Give each multi-select option a unique string value. The form receives repeated entries under its `name`.
- `PasswordInput` starts concealed and defaults to `autoComplete="current-password"`. Use `autoComplete="new-password"` for registration. Translate the visibility action with `showLabel` and `hideLabel`. Disabling the input or its `FieldRoot` conceals the value and disables the toggle. Use `readOnly` to allow inspection without editing.
- `PinInput` defaults to six numeric slots. Set `length` to a positive integer and use `validationType="alphanumeric"` for mixed codes. The first slot requests `one-time-code` autofill. Keep controlled values as strings to preserve leading zeroes. Use `mask` to obscure characters and `required` to prevent incomplete submission. The [Membership example](../../src/templates/membership/membership.tsx) shows both inputs with demo data and autofill turned off.
- `Stepper` takes unique step names and a zero-based `current` index. Supplying `onStepChange` makes completed steps buttons. Label the sequence with `aria-label`.
- Compose `ContextMenuRoot`, `ContextMenuTrigger`, `ContextMenuContent` and `ContextMenuItem`. Name the content with `aria-label`. Right-click, long-press or focus the trigger and press Shift + F10 or the Context Menu key. Escape closes the menu and restores focus to the trigger. Use `disabled` on individual items to keep unavailable actions visible. Keep essential actions available outside the context menu too.

```tsx
import { FieldRoot, FieldLabel, MultiSelect, PinInput, Stepper } from "@glitchednexus/rai";

<>
  <Stepper steps={["Profile", "Verify"]} current={1} aria-label="Setup" />
  <FieldRoot>
    <FieldLabel>Verification code</FieldLabel>
    <PinInput name="code" length={6} required />
  </FieldRoot>
  <FieldRoot>
    <FieldLabel>Topics</FieldLabel>
    <MultiSelect name="topics" options={[{ value: "projects", label: "Projects" }]} />
  </FieldRoot>
</>;
```
