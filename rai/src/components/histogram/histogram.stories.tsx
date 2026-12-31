import type { Meta, StoryObj } from "@storybook/react-vite";
import { Histogram } from "./histogram";
import { builds } from "../../fixtures/analytics";
const meta = {
  title: "Data Visualization/Histogram",
  component: Histogram,
  parameters: { layout: "padded" },
  render: (args) => (
    <div style={{ maxInlineSize: "48rem" }}>
      <Histogram {...args} />
    </div>
  ),
  args: {
    title: "Build duration",
    description: "Seconds per build",
    data: builds.map((r) => r.seconds),
    bins: 8,
    countLabel: "Builds",
  },
} satisfies Meta<typeof Histogram>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Coarse: Story = { args: { bins: 4 } };
export const Table: Story = { args: { defaultView: "table" } };
export const Empty: Story = { args: { data: [] } };
export const Textured: Story = { args: { texture: true } };
export const Constant: Story = { args: { data: [24, 24, 24] } };
