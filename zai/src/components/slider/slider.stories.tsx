import type { Meta, StoryObj } from "@storybook/react-vite";
import { Slider } from "../../index";
const meta = {
  component: Slider,
  args: { label: "Opacity", defaultValue: 65 },
  render: (args) => (
    <div className="zai-story-preview">
      <Slider {...args} />
    </div>
  ),
} satisfies Meta<typeof Slider>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Range: Story = {
  args: { label: "Font size", defaultValue: [12, 32], min: 8, max: 72, minStepsBetweenValues: 1 },
};
export const Disabled: Story = { args: { disabled: true } };
export const Percentage: Story = {
  args: { max: 1, step: 0.05, defaultValue: 0.5, format: { style: "percent" } },
};
