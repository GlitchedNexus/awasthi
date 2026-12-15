import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/button";
import { Tooltip } from "./tooltip";

const meta = {
  component: Tooltip,
  parameters: { layout: "centered" },
  args: { content: "Download a CSV of visible rows", children: <Button size="sm">Export</Button> },
} satisfies Meta<typeof Tooltip>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Shortcut: Story = {
  args: {
    side: "bottom",
    content: <span className="zai-metadata">⌘ K / Ctrl K</span>,
    children: <Button variant="secondary">Commands</Button>,
  },
};
