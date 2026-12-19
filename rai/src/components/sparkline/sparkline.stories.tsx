import type { Meta, StoryObj } from "@storybook/react-vite";
import { Sparkline } from "./sparkline";

const meta = {
  id: "components-sparkline",
  title: "Data Visualization/Sparkline",
  component: Sparkline,
  render: (args) => (
    <div style={{ inlineSize: "10rem" }}>
      <Sparkline {...args} />
    </div>
  ),
  args: {
    values: [120, 132, 128, 141, 150, 149, 162, 158, 171, 168, 179, 184],
    label: "Up from 120 to 184 over 12 weeks",
  },
} satisfies Meta<typeof Sparkline>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithGap: Story = {
  args: {
    values: [12, 14, 13, null, null, 18, 17, 21, 19, 24],
    label: "Up from 12 to 24 over 10 days, with 2 days missing",
  },
};
export const Flat: Story = {
  args: { values: [5, 5, 5, 5, 5, 5], label: "Steady at 5 over 6 days" },
};
