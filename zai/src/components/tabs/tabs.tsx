import { Tabs } from "@base-ui/react/tabs";
import type { ComponentProps } from "react";
import { withClassName } from "../../class-name";

export const TabsRoot = Tabs.Root;

export function TabsList({ className, ...props }: ComponentProps<typeof Tabs.List>) {
  return <Tabs.List {...props} className={withClassName("zai-tabs-list", className)} />;
}

export function TabsTab({ className, ...props }: ComponentProps<typeof Tabs.Tab>) {
  return <Tabs.Tab {...props} className={withClassName("zai-tabs-tab", className)} />;
}

export function TabsPanel({ className, ...props }: ComponentProps<typeof Tabs.Panel>) {
  return <Tabs.Panel {...props} className={withClassName("zai-tabs-panel", className)} />;
}
