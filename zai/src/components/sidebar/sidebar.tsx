import type { ComponentProps } from "react";
import { withClassName } from "../../class-name";

export type SidebarProps = ComponentProps<"nav">;

export function Sidebar({ className, ...props }: SidebarProps) {
  return <nav {...props} className={withClassName("zai-sidebar", className)} />;
}
