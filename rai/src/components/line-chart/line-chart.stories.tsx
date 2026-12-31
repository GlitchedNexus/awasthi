import type { Meta, StoryObj } from "@storybook/react-vite";
import { latencyByDay, signupsBySource } from "../../fixtures/charts";
import { LineChart } from "./line-chart";

type Day = (typeof latencyByDay)[number];
type Month = (typeof signupsBySource)[number];

const ms = (value: number) => `${value} ms`;

const meta = {
  id: "components-line-chart",
  title: "Data Visualization/Line Chart",
  component: LineChart,
  parameters: { layout: "padded" },
  render: (args) => (
    <div style={{ maxInlineSize: "48rem" }}>
      <LineChart {...args} />
    </div>
  ),
  args: {
    title: "API latency",
    description: "September 2026, by percentile. The p99 sample for 13 September is missing.",
    data: latencyByDay,
    x: (row: Day) => row.date,
    series: [
      { id: "p50", label: "p50", value: (row: Day) => row.p50 },
      { id: "p95", label: "p95", value: (row: Day) => row.p95 },
      { id: "p99", label: "p99", value: (row: Day) => row.p99 },
    ],
    formatValue: ms,
    locale: "en",
    timeZone: "UTC",
  },
} satisfies Meta<typeof LineChart<Day>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

const single = (props: { title: string; area?: boolean; limit?: number }) => (
  <div style={{ maxInlineSize: "48rem" }}>
    <LineChart
      title={props.title}
      description="September 2026"
      data={latencyByDay}
      x={(row) => row.date}
      series={[{ id: "p95", label: "p95", value: (row) => row.p95 }]}
      area={props.area}
      references={props.limit ? [{ label: "Limit", value: props.limit }] : undefined}
      formatValue={ms}
      locale="en"
      timeZone="UTC"
    />
  </div>
);

export const WithLimit: Story = { render: () => single({ title: "p95 latency", limit: 400 }) };

export const Area: Story = { render: () => single({ title: "p95 latency", area: true }) };

export const StackedArea: Story = {
  render: () => (
    <div style={{ maxInlineSize: "48rem" }}>
      <LineChart
        title="Sign-ups by source"
        description="2026, by month"
        data={signupsBySource}
        x={(row: Month) => row.month}
        xLabel="Month"
        series={[
          { id: "organic", label: "Organic", value: (row) => row.organic },
          { id: "referral", label: "Referral", value: (row) => row.referral },
          { id: "paid", label: "Paid", value: (row) => row.paid },
        ]}
        area="stacked"
        locale="en"
        timeZone="UTC"
      />
    </div>
  ),
};

export const CategoryAxis: Story = {
  render: () => (
    <div style={{ maxInlineSize: "36rem" }}>
      <LineChart
        title="Error rate by release"
        data={[
          { release: "v4.0", errors: 1.8 },
          { release: "v4.1", errors: 1.2 },
          { release: "v4.2", errors: 2.6 },
          { release: "v4.3", errors: 0.9 },
          { release: "v4.4", errors: 0.7 },
        ]}
        x={(row) => row.release}
        xLabel="Release"
        series={[{ id: "errors", label: "Error rate", value: (row) => row.errors }]}
        formatValue={(value) => `${value}%`}
      />
    </div>
  ),
};

export const Refreshing: Story = { args: { refreshing: true } };
