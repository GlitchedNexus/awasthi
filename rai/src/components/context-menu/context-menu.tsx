import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { ContextMenu as Base } from "@base-ui/react/context-menu";
export { MenuItem as ContextMenuItem, MenuSeparator as ContextMenuSeparator } from "../menu/menu";
export const ContextMenuRoot = Base.Root;
export type ContextMenuTriggerProps = ComponentProps<typeof Base.Trigger>;
export function ContextMenuTrigger({ className, onKeyDown, ...props }: ContextMenuTriggerProps) {
  return (
    <Base.Trigger
      tabIndex={0}
      {...props}
      className={withClassName("rai-context-trigger", className)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (
          event.defaultPrevented ||
          !(event.key === "ContextMenu" || (event.shiftKey && event.key === "F10"))
        )
          return;
        event.preventDefault();
        const { left, bottom } = event.currentTarget.getBoundingClientRect();
        event.currentTarget.dispatchEvent(
          new MouseEvent("contextmenu", {
            bubbles: true,
            cancelable: true,
            clientX: left,
            clientY: bottom,
            button: 2,
          }),
        );
      }}
    />
  );
}
export type ContextMenuContentProps = ComponentProps<typeof Base.Popup>;
export function ContextMenuContent({ className, ...props }: ContextMenuContentProps) {
  return (
    <Base.Portal>
      <Base.Positioner className="rai-menu-positioner">
        <Base.Popup {...props} className={withClassName("rai-menu", className)} />
      </Base.Positioner>
    </Base.Portal>
  );
}
