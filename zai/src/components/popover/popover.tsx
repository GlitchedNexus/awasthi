import { Popover } from "@base-ui/react/popover";
import type { ComponentProps } from "react";
import { withClassName } from "../../class-name";

export const PopoverRoot = Popover.Root;
export const PopoverTrigger = Popover.Trigger;
export const PopoverClose = Popover.Close;

export type PopoverContentProps = ComponentProps<typeof Popover.Popup> & {
  positionerProps?: Omit<ComponentProps<typeof Popover.Positioner>, "children">;
};

export function PopoverContent({ className, positionerProps, ...props }: PopoverContentProps) {
  return (
    <Popover.Portal>
      <Popover.Positioner
        sideOffset={8}
        {...positionerProps}
        className={withClassName("zai-popover-positioner", positionerProps?.className)}
      >
        <Popover.Popup {...props} className={withClassName("zai-popover", className)} />
      </Popover.Positioner>
    </Popover.Portal>
  );
}

export function PopoverTitle({ className, ...props }: ComponentProps<typeof Popover.Title>) {
  return <Popover.Title {...props} className={withClassName("zai-popover-title", className)} />;
}

export function PopoverDescription({
  className,
  ...props
}: ComponentProps<typeof Popover.Description>) {
  return (
    <Popover.Description
      {...props}
      className={withClassName("zai-popover-description", className)}
    />
  );
}
