import type { Meta, StoryObj } from "@storybook/react-vite";
import { Toolbar, ToolbarButton } from "../../index";
import { useState } from "react";
import type { ToolbarProps } from "./toolbar";
function Tools(props: ToolbarProps) {
  const [active, setActive] = useState("List");
  return (
    <Toolbar {...props} aria-label="View">
      {["List", "Grid", "Timeline"].map((name) => (
        <ToolbarButton key={name} aria-pressed={active === name} onClick={() => setActive(name)}>
          {name}
        </ToolbarButton>
      ))}
    </Toolbar>
  );
}
const meta = {
  id: "components-toolbar",
  title: "Layout/Toolbar",
  component: Toolbar,
  render: (args) => <Tools {...args} />,
} satisfies Meta<typeof Toolbar>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Vertical: StoryObj<typeof meta> = { args: { orientation: "vertical" } };
export const Disabled: StoryObj<typeof meta> = { args: { disabled: true } };
