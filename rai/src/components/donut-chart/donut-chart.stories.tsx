import type { Meta, StoryObj } from "@storybook/react-vite";
import { DonutChart } from "./donut-chart";
import { requestsByRegion } from "../../fixtures/analytics";
const meta = {
  title: "Data Visualization/Donut Chart",
  component: DonutChart,
  parameters: { layout: "padded" },
  render: (args) => (
    <div style={{ maxInlineSize: "48rem" }}>
      <DonutChart {...args} />
    </div>
  ),
  args: {
    title: "Requests by region",
    data: requestsByRegion,
    category: (r) => r.region,
    value: (r) => r.requests,
    valueLabel: "Requests",
    categoryLabel: "Region",
  },
} satisfies Meta<typeof DonutChart<(typeof requestsByRegion)[number]>>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const SingleRegion: Story = { args: { data: requestsByRegion.slice(0, 1) } };
export const Table: Story = { args: { defaultView: "table" } };
export const Empty: Story = { args: { data: [] } };
export const Textured: Story = { args: { texture: true } };
export const LongLabels: Story = {
  args: {
    title: "Requests by service",
    categoryLabel: "Service",
    data: [
      { region: "InternationalWorkspaceNotificationsProduction", requests: 240 },
      { region: "Search", requests: 120 },
      { region: "Archive", requests: 0 },
    ],
  },
};
