import type { Meta, StoryObj } from "@storybook/react-vite";
import { useId } from "react";
import { Switch } from "./switch";

const meta = {
  component: Switch,
  render: function Preview(args) {
    const id = useId();
    return (
      <label htmlFor={id}>
        <Switch {...args} id={id} /> Sync automatically
      </label>
    );
  },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Checked: Story = { args: { defaultChecked: true } };
export const Disabled: Story = { args: { disabled: true, defaultChecked: true } };
