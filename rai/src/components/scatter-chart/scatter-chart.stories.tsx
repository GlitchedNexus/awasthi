import type { Meta, StoryObj } from "@storybook/react-vite";
import { ScatterChart } from "./scatter-chart";
import { builds } from "../../fixtures/analytics";
const meta = {
  title: "Data Visualization/Scatter Chart",
  component: ScatterChart,
  parameters: { layout: "padded" },
  render: (args) => (
    <div style={{ maxInlineSize: "48rem" }}>
      <ScatterChart {...args} />
    </div>
  ),
  args: {
    title: "Build duration by change size",
    data: builds,
    category: (r) => r.name,
    x: (r) => r.files,
    y: (r) => r.seconds,
    xLabel: "Files changed",
    yLabel: "Duration (s)",
    categoryLabel: "Build",
  },
} satisfies Meta<typeof ScatterChart<(typeof builds)[number]>>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const SingleBuild: Story = { args: { data: builds.slice(0, 1) } };
export const Table: Story = { args: { defaultView: "table" } };
export const Empty: Story = { args: { data: [] } };
export const Overlapping: Story = {
  args: {
    data: [
      { name: "Build #7420", files: 12, seconds: 32 },
      { name: "Build #7421", files: 12, seconds: 32 },
      { name: "Build #7422", files: 16, seconds: 35 },
    ],
  },
};
