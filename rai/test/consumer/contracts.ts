import type {
  BarChartProps,
  ChartColor,
  ChartReference,
  TreeAccessors,
  TreeLabels,
  TreeMove,
  TreeOptions,
} from "@glitchednexus/rai";

const color: ChartColor = 2;
const target: ChartReference = { label: "Target", value: 10 };
export const chart: BarChartProps<{ count: number }> = {
  title: "Deployments",
  data: [{ count: 4 }],
  category: (row) => String(row.count),
  series: [{ id: "count", label: "Deployments", value: (row) => row.count, color }],
  references: [target],
};

type Section = { id: string; name: string; children?: Section[] };
const accessors: TreeAccessors<Section> = {
  getItemId: (section) => section.id,
  getItemLabel: (section) => section.name,
  getChildren: (section) => section.children,
};
const labels: TreeLabels = { loading: "Loading sections" };
export const tree: TreeOptions<Section> = {
  ...accessors,
  items: [{ id: "billing", name: "Billing" }],
  labels,
  onMove: ({ id, parentId, index }: TreeMove) => ({ id, parentId, index }),
};

// @ts-expect-error ARC-008 Internal implementation modules are private.
type PrivateTree = typeof import("@glitchednexus/rai/src/internal/tree/tree-core");
// @ts-expect-error ARC-008 Story data is private.
type PrivateCharts = typeof import("@glitchednexus/rai/src/fixtures/charts");
