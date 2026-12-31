import type { Meta, StoryObj } from "@storybook/react-vite";
import { storageByType } from "../../fixtures/charts";
import { SegmentedBar } from "./segmented-bar";

const bytes = (value: number) =>
  new Intl.NumberFormat("en", {
    notation: "compact",
    style: "unit",
    unit: "byte",
    unitDisplay: "narrow",
  }).format(value);

const meta = {
  id: "components-segmented-bar",
  title: "Data Visualization/Segmented Bar",
  component: SegmentedBar,
  render: (args) => (
    <div style={{ maxInlineSize: "32rem" }}>
      <SegmentedBar {...args} />
    </div>
  ),
  args: {
    label: "Storage by file type",
    parts: storageByType,
    formatValue: bytes,
  },
} satisfies Meta<typeof SegmentedBar>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Thin: Story = {};
export const Tall: Story = { args: { size: "tall" } };
export const TallWithValues: Story = { args: { size: "tall", show: "value" } };
export const Textured: Story = { args: { size: "tall", texture: true } };
