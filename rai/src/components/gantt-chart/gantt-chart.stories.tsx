import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { SelectContent, SelectItem, SelectRoot, SelectTrigger } from "../select/select";
import { GanttChart, type GanttZoom } from "./gantt-chart";
import { plan, planAccessors, planLegend } from "./story-data";

const zooms: { label: string; value: GanttZoom }[] = [
  { label: "Days", value: "day" },
  { label: "Weeks", value: "week" },
  { label: "Months", value: "month" },
  { label: "Quarters", value: "quarter" },
];

const today = new Date(Date.UTC(2026, 1, 18));

function Plan({ initialZoom = "week" }: { initialZoom?: GanttZoom }) {
  const [zoom, setZoom] = useState<GanttZoom>(initialZoom);
  return (
    <div style={{ maxInlineSize: "64rem" }}>
      <GanttChart
        title="Website relaunch"
        description="Hover or focus a row for its details. Arrows show what must finish first."
        items={plan}
        {...planAccessors}
        legend={planLegend}
        zoom={zoom}
        today={today}
        timeZone="UTC"
        actions={
          <SelectRoot items={zooms} value={zoom} onValueChange={(value) => value && setZoom(value)}>
            <SelectTrigger aria-label="Zoom" />
            <SelectContent>
              {zooms.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </SelectRoot>
        }
      />
    </div>
  );
}

const meta = {
  id: "components-gantt-chart",
  title: "Data Visualization/Gantt Chart",
  component: GanttChart,
  render: () => <Plan />,
} satisfies Meta;
export default meta;
type Story = StoryObj;

export const Default: Story = {};
/** Weekends are shaded at day zoom. */
export const Days: Story = { render: () => <Plan initialZoom="day" /> };
export const Quarters: Story = { render: () => <Plan initialZoom="quarter" /> };
export const Scrolling: Story = {
  render: () => (
    <div style={{ maxInlineSize: "40rem" }}>
      <GanttChart
        title="Website relaunch"
        items={plan}
        {...planAccessors}
        legend={planLegend}
        today={today}
        timeZone="UTC"
        maxHeight={240}
      />
    </div>
  ),
};
