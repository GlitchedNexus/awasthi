import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { Toolbar as BaseToolbar } from "@base-ui/react/toolbar";

export type ToolbarProps = ComponentProps<typeof BaseToolbar.Root>;
export type ToolbarButtonProps = ComponentProps<typeof BaseToolbar.Button>;

export function Toolbar({ className, ...props }: ToolbarProps) {
  return <BaseToolbar.Root {...props} className={withClassName("rai-toolbar", className)} />;
}

export function ToolbarButton({ className, ...props }: ToolbarButtonProps) {
  return (
    <BaseToolbar.Button
      {...props}
      data-variant="secondary"
      className={withClassName("rai-button rai-toolbar-button", className)}
    />
  );
}
