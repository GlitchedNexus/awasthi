import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { BarChart } from "../bar-chart/bar-chart";
import { FieldLabel, FieldRoot } from "../field/field";
import { LineChart } from "../line-chart/line-chart";
import { Meter } from "../meter/meter";
import { SegmentedBar } from "../segmented-bar/segmented-bar";
import { SelectContent, SelectItem, SelectRoot, SelectTrigger } from "../select/select";
import { StatTile } from "../stat-tile/stat-tile";
import { ChartFrame, ChartLegend } from "./chart";
import { deploymentsByWeek, latencyByDay, storageByType } from "../../fixtures/charts";

const meta = {
  id: "components-chart",
  title: "Data Visualization/Chart",
  component: ChartFrame,
  parameters: { layout: "padded" },
  args: {
    title: "Release health",
    description: "A custom figure inside the shared frame",
    children: null,
  },
  render: (args) => (
    <div style={{ maxInlineSize: "32rem" }}>
      <ChartFrame
        {...args}
        legend={
          <ChartLegend
            items={[
              { id: "passed", label: "Passed", color: 4, detail: "182" },
              { id: "flaky", label: "Flaky", color: 6, detail: "9" },
              { id: "failed", label: "Failed", color: 7, detail: "3" },
            ]}
          />
        }
      >
        <SegmentedBar
          label="Test results"
          size="tall"
          parts={[
            { id: "passed", label: "Passed", value: 182, color: 4 },
            { id: "flaky", label: "Flaky", value: 9, color: 6 },
            { id: "failed", label: "Failed", value: 3, color: 7 },
          ]}
        />
      </ChartFrame>
    </div>
  ),
} satisfies Meta<typeof ChartFrame>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Frame: Story = {};

const ranges = [
  { label: "Last 7 days", value: "7" },
  { label: "Last 30 days", value: "30" },
  { label: "Last 90 days", value: "90" },
];

function Dashboard() {
  const [range, setRange] = useState("30");
  const [shown, setShown] = useState("30");
  const refreshing = range !== shown;
  // Simulates a refetch: the previous render stays, dimmed, until the new data arrives.
  useEffect(() => {
    const timer = setTimeout(() => setShown(range), 900);
    return () => clearTimeout(timer);
  }, [range]);
  const days = latencyByDay.slice(-Number(shown));

  return (
    <div style={{ display: "grid", gap: "2rem", maxInlineSize: "64rem" }}>
      {/* Filters sit in one row above everything they scope. */}
      <div style={{ display: "flex", gap: "1rem", alignItems: "end" }}>
        <FieldRoot style={{ inlineSize: "12rem" }}>
          <FieldLabel>Time range</FieldLabel>
          <SelectRoot
            items={ranges}
            value={range}
            onValueChange={(value) => value && setRange(value)}
          >
            <SelectTrigger />
            <SelectContent>
              {ranges.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </SelectRoot>
        </FieldRoot>
      </div>
      <div
        aria-busy={refreshing || undefined}
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(12rem, 1fr))",
          gap: "2rem",
          opacity: refreshing ? 0.5 : 1,
        }}
      >
        <StatTile
          label="Deployments"
          value={1284}
          locale="en"
          delta={{ value: 0.12, label: "vs previous period", format: { style: "percent" } }}
          trend={[120, 132, 128, 141, 150, 149, 162, 158, 171, 168, 179, 184]}
          trendLabel="Up from 120 to 184 over 12 weeks"
        />
        <StatTile
          label="Median latency"
          value="182 ms"
          delta={{ value: -24, label: "ms vs previous period", goodWhen: "down" }}
        />
        <Meter label="Build minutes" value={86} warningAt={80} criticalAt={95} locale="en" />
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(24rem, 1fr))",
          gap: "2rem",
        }}
      >
        <LineChart
          title="API latency"
          data={days}
          x={(row) => row.date}
          series={[
            { id: "p50", label: "p50", value: (row) => row.p50 },
            { id: "p95", label: "p95", value: (row) => row.p95 },
          ]}
          formatValue={(value) => `${value} ms`}
          locale="en"
          timeZone="UTC"
          refreshing={refreshing}
        />
        <BarChart
          title="Deployments by environment"
          data={deploymentsByWeek}
          category={(row) => row.week}
          categoryLabel="Week"
          series={[
            { id: "production", label: "Production", value: (row) => row.production },
            { id: "staging", label: "Staging", value: (row) => row.staging },
          ]}
          stacked
          refreshing={refreshing}
        />
      </div>
      <ChartFrame title="Storage" description="884 MB of 1 GB used">
        <SegmentedBar label="Storage by file type" parts={storageByType} locale="en" />
      </ChartFrame>
    </div>
  );
}

export const DashboardLayout: Story = { render: () => <Dashboard /> };
