import type { Meta, StoryObj } from "@storybook/react-vite";
import { StatTile } from "./stat-tile";

const trend = [120, 132, 128, 141, 150, 149, 162, 158, 171, 168, 179, 184];

const meta = {
  id: "components-stat-tile",
  title: "Data Visualization/Stat Tile",
  component: StatTile,
  render: (args) => (
    <div style={{ maxInlineSize: "16rem" }}>
      <StatTile {...args} />
    </div>
  ),
  args: {
    label: "Active workspaces",
    value: 1284,
    locale: "en",
    delta: { value: 0.12, label: "vs last week", format: { style: "percent" } },
    trend,
    trendLabel: "Up from 120 to 184 over 12 weeks",
  },
} satisfies Meta<typeof StatTile>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const DownIsGood: Story = {
  args: {
    label: "Median response time",
    value: "182 ms",
    delta: { value: -24, label: "ms vs last week", goodWhen: "down" },
    trend: [240, 232, 228, 219, 214, 210, 205, 198, 196, 190, 186, 182],
    trendLabel: "Down from 240 to 182 milliseconds over 12 weeks",
  },
};

export const Worsening: Story = {
  args: {
    label: "Failed jobs",
    value: 37,
    delta: { value: 9, label: "vs yesterday", goodWhen: "down" },
    trend: undefined,
  },
};

export const Compact: Story = {
  args: { label: "Requests today", value: 12_940_000, delta: undefined, trend: undefined },
};

export const Hero: Story = {
  render: (args) => (
    <div style={{ maxInlineSize: "24rem" }}>
      <StatTile {...args} size="hero" />
    </div>
  ),
};

export const Row: Story = {
  render: () => (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(12rem, 1fr))",
        gap: "2rem",
        maxInlineSize: "56rem",
      }}
    >
      <StatTile
        label="Active workspaces"
        value={1284}
        locale="en"
        delta={{ value: 0.12, label: "vs last week", format: { style: "percent" } }}
        trend={trend}
        trendLabel="Up from 120 to 184 over 12 weeks"
      />
      <StatTile
        label="Median response time"
        value="182 ms"
        delta={{ value: -24, label: "ms vs last week", goodWhen: "down" }}
      />
      <StatTile label="Open incidents" value={0} delta={{ value: 0, label: "vs last week" }} />
    </div>
  ),
};
