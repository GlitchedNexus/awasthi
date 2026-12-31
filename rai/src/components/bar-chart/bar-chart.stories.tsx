import type { Meta, StoryObj } from "@storybook/react-vite";
import { budgetVariance, deploymentsByWeek } from "../../fixtures/charts";
import { requestsByRegion } from "../../fixtures/analytics";
import { BarChart } from "./bar-chart";

type Week = (typeof deploymentsByWeek)[number];

const environments = [
  { id: "production", label: "Production", value: (row: Week) => row.production },
  { id: "staging", label: "Staging", value: (row: Week) => row.staging },
  { id: "preview", label: "Preview", value: (row: Week) => row.preview },
];

const meta = {
  id: "components-bar-chart",
  title: "Data Visualization/Bar Chart",
  component: BarChart,
  parameters: { layout: "padded" },
  render: (args) => (
    <div style={{ maxInlineSize: "48rem" }}>
      <BarChart {...args} />
    </div>
  ),
  args: {
    title: "Deployments by environment",
    description: "Last six weeks",
    data: deploymentsByWeek,
    category: (row: Week) => row.week,
    categoryLabel: "Week",
    series: environments,
  },
} satisfies Meta<typeof BarChart<Week>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Grouped: Story = {};

export const Stacked: Story = { args: { stacked: true, showValues: true } };

export const WithTarget: Story = {
  render: () => (
    <div style={{ maxInlineSize: "48rem" }}>
      <BarChart
        title="Production deployments"
        description="Last six weeks"
        data={deploymentsByWeek}
        category={(row) => row.week}
        categoryLabel="Week"
        series={[{ id: "production", label: "Production", value: (row) => row.production }]}
        showValues
        references={[{ label: "Target", value: 25 }]}
      />
    </div>
  ),
};

export const Horizontal: Story = {
  render: () => (
    <div style={{ maxInlineSize: "36rem" }}>
      <BarChart
        title="Requests by region"
        description="Past 24 hours"
        data={requestsByRegion}
        category={(row) => row.region}
        categoryLabel="Region"
        series={[{ id: "requests", label: "Requests", value: (row) => row.requests }]}
        orientation="horizontal"
        showValues
        locale="en"
      />
    </div>
  ),
};

export const PositiveAndNegative: Story = {
  render: () => (
    <div style={{ maxInlineSize: "36rem" }}>
      <BarChart
        title="Budget variance"
        description="Percent over or under plan this quarter"
        data={budgetVariance}
        category={(row) => row.team}
        categoryLabel="Team"
        series={[{ id: "variance", label: "Variance", value: (row) => row.variance }]}
        orientation="horizontal"
        showValues
        formatValue={(value) => `${value > 0 ? "+" : ""}${value}%`}
      />
    </div>
  ),
};

export const Textured: Story = {
  args: { stacked: true, texture: true, description: "Hatched fills for print and forced colors" },
};

export const TableView: Story = {
  render: (args) => (
    <div style={{ maxInlineSize: "48rem" }}>
      <BarChart {...args} defaultView="table" />
    </div>
  ),
};

export const Empty: Story = { args: { data: [], empty: "No deployments in this period" } };
