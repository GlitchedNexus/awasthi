import type { Meta, StoryObj } from "@storybook/react-vite";
import { activityByHour, weekdays } from "../../fixtures/charts";
import { Heatmap } from "./heatmap";

type Cell = (typeof activityByHour)[number];

const meta = {
  id: "components-heatmap",
  title: "Data Visualization/Heatmap",
  component: Heatmap,
  parameters: { layout: "padded" },
  render: (args) => (
    <div style={{ maxInlineSize: "56rem" }}>
      <Heatmap {...args} />
    </div>
  ),
  args: {
    title: "Activity by hour",
    description: "Events per hour, last week. Sunday 03:00 is missing.",
    data: activityByHour,
    x: (cell: Cell) => cell.hour,
    y: (cell: Cell) => cell.day,
    value: (cell: Cell) => cell.events,
    yLabel: "Day",
  },
} satisfies Meta<typeof Heatmap<Cell>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Sequential: Story = {};

const change = weekdays.flatMap((day, row) =>
  ["Search", "Checkout", "Profile", "Settings", "Billing", "Support"].map((page, column) => ({
    day,
    page,
    change: Math.round(30 * Math.sin(row * 1.3 + column * 0.9)),
  })),
);

export const Diverging: Story = {
  render: () => (
    <div style={{ maxInlineSize: "40rem" }}>
      <Heatmap
        title="Change in page views"
        description="Percent change from the week before"
        data={change}
        x={(cell) => cell.page}
        y={(cell) => cell.day}
        value={(cell) => cell.change}
        yLabel="Day"
        scale="diverging"
        formatValue={(value) => `${value > 0 ? "+" : ""}${value}%`}
      />
    </div>
  ),
};
