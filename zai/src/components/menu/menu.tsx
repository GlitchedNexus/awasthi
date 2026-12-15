import { Menu } from "@base-ui/react/menu";
import type { ComponentProps } from "react";
import { withClassName } from "../../class-name";

export const MenuRoot = Menu.Root;
export const MenuTrigger = Menu.Trigger;
export const MenuGroup = Menu.Group;

export type MenuContentProps = ComponentProps<typeof Menu.Popup> & {
  positionerProps?: Omit<ComponentProps<typeof Menu.Positioner>, "children">;
};

export function MenuContent({ className, positionerProps, ...props }: MenuContentProps) {
  return (
    <Menu.Portal>
      <Menu.Positioner
        align="start"
        sideOffset={4}
        {...positionerProps}
        className={withClassName("zai-menu-positioner", positionerProps?.className)}
      >
        <Menu.Popup {...props} className={withClassName("zai-menu", className)} />
      </Menu.Positioner>
    </Menu.Portal>
  );
}

export type MenuItemProps = ComponentProps<typeof Menu.Item> & {
  /** Use `danger` for destructive actions such as reject, suspend, or delete. */
  tone?: "neutral" | "danger";
};

export function MenuItem({ className, tone = "neutral", ...props }: MenuItemProps) {
  return (
    <Menu.Item {...props} className={withClassName("zai-menu-item", className)} data-tone={tone} />
  );
}

export function MenuGroupLabel({ className, ...props }: ComponentProps<typeof Menu.GroupLabel>) {
  return (
    <Menu.GroupLabel {...props} className={withClassName("zai-menu-group-label", className)} />
  );
}

export function MenuSeparator({ className, ...props }: ComponentProps<typeof Menu.Separator>) {
  return <Menu.Separator {...props} className={withClassName("zai-menu-separator", className)} />;
}
