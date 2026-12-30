import { Combobox } from "@base-ui/react/combobox";
import type { ComponentProps, ReactNode } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { CheckIcon, ChevronDownIcon, XIcon } from "lucide-react";
import { Icon } from "../icon/icon";

export const ComboboxRoot = Combobox.Root;
export const ComboboxGroup = Combobox.Group;
export const useComboboxFilter = Combobox.useFilter;

export type ComboboxInputProps = ComponentProps<typeof Combobox.Input> & {
  /** Accessible name of the button that clears the selection. */
  clearLabel?: string;
  /** Accessible name of the button that opens the list. */
  triggerLabel?: string;
};

/**
 * The text input with clear and open buttons. Label it with `FieldLabel` inside a `FieldRoot`,
 * a native `label`, or `aria-label`.
 */
export function ComboboxInput({
  className,
  clearLabel = "Clear selection",
  triggerLabel = "Show options",
  ...props
}: ComboboxInputProps) {
  return (
    <Combobox.InputGroup className="rai-combobox">
      <Combobox.Input
        {...props}
        className={withClassName("rai-input rai-combobox-input", className)}
      />
      <span className="rai-combobox-buttons">
        <Combobox.Clear className="rai-combobox-button" aria-label={clearLabel}>
          <Icon icon={XIcon} />
        </Combobox.Clear>
        <Combobox.Trigger className="rai-combobox-button" aria-label={triggerLabel}>
          <Icon icon={ChevronDownIcon} />
        </Combobox.Trigger>
      </span>
    </Combobox.InputGroup>
  );
}

export type ComboboxContentProps = Omit<ComponentProps<typeof Combobox.Popup>, "children"> & {
  children: ComponentProps<typeof Combobox.List>["children"];
  /** Shown when no item matches the search. */
  empty?: ReactNode;
  /** Loading or error text for async searches. It is announced to screen readers. */
  status?: ReactNode;
  positionerProps?: Omit<ComponentProps<typeof Combobox.Positioner>, "children">;
};

export function ComboboxContent({
  children,
  empty = "No matches",
  status,
  className,
  positionerProps,
  ...props
}: ComboboxContentProps) {
  return (
    <Combobox.Portal>
      <Combobox.Positioner
        sideOffset={4}
        {...positionerProps}
        className={withClassName("rai-select-positioner", positionerProps?.className)}
      >
        <Combobox.Popup
          {...props}
          className={withClassName("rai-select-popup rai-combobox-popup", className)}
        >
          <Combobox.Status className="rai-combobox-status">{status}</Combobox.Status>
          <Combobox.Empty className="rai-combobox-empty">{status == null && empty}</Combobox.Empty>
          <Combobox.List className="rai-select-list rai-combobox-list">{children}</Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  );
}

export function ComboboxItem({
  children,
  className,
  ...props
}: ComponentProps<typeof Combobox.Item>) {
  return (
    <Combobox.Item {...props} className={withClassName("rai-select-item", className)}>
      <Combobox.ItemIndicator className="rai-select-indicator">
        <Icon icon={CheckIcon} />
      </Combobox.ItemIndicator>
      {children}
    </Combobox.Item>
  );
}

export function ComboboxGroupLabel({
  className,
  ...props
}: ComponentProps<typeof Combobox.GroupLabel>) {
  return (
    <Combobox.GroupLabel {...props} className={withClassName("rai-menu-group-label", className)} />
  );
}
