import type { Meta, StoryObj } from "@storybook/react-vite";
import { WaterfallChart } from "./waterfall-chart";
import { queueChanges } from "../../fixtures/analytics";
const meta = {
  title: "Data Visualization/Waterfall Chart",
  component: WaterfallChart,
  parameters: { layout: "padded" },
  render: (args) => (
    <div style={{ maxInlineSize: "48rem" }}>
      <WaterfallChart {...args} />
    </div>
  ),
  args: {
    title: "Issue backlog",
    initial: 46,
    data: queueChanges,
    category: (r) => r.step,
    change: (r) => r.change,
  },
} satisfies Meta<typeof WaterfallChart<(typeof queueChanges)[number]>>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const CrossingZero: Story = {
  args: {
    initial: 4,
    data: [
      { step: "Added", change: 10 },
      { step: "Removed", change: -20 },
      { step: "Restored", change: 9 },
    ],
  },
};
export const Table: Story = { args: { defaultView: "table" } };
export const Empty: Story = { args: { data: [] } };
export const Textured: Story = { args: { texture: true } };
export const NoOpeningBalance: Story = { args: { initial: undefined } };
