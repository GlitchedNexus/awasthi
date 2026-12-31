import { numberFormatter, type ChartColor } from "../chart/chart-core";
import type { FigureOptions } from "../chart/interactive-figure";
import { RangeBars, type RangeBar } from "../chart/range-bars";

export type WaterfallChartProps<Datum> = FigureOptions & {
  data: readonly Datum[];
  category: (datum: Datum) => string;
  change: (datum: Datum) => number;
  initial?: number;
  formatValue?: (value: number) => string;
  labels?: FigureOptions["labels"] & {
    category?: string;
    opening?: string;
    increase?: string;
    decrease?: string;
    change?: string;
    balance?: string;
    total?: string;
  };
};

export function WaterfallChart<Datum>(props: WaterfallChartProps<Datum>) {
  const {
    data,
    category,
    change,
    initial = 0,
    labels,
    formatValue = numberFormatter(props.locale),
  } = props;
  const total = labels?.total ?? "Total";
  const rows: RangeBar[] = [];
  let balance = initial;
  if (!Number.isFinite(initial)) throw new RangeError("Starting value must be finite.");
  function add(label: string, start: number, end: number, delta: number, color: ChartColor) {
    rows.push({ label, start, end, values: [delta, end], color });
  }
  if (data.length) {
    if (props.initial !== undefined) add(labels?.opening ?? "Opening", 0, initial, 0, 1);
    for (const datum of data) {
      const delta = change(datum);
      if (!Number.isFinite(balance + delta)) throw new RangeError("Running total must be finite.");
      add(category(datum), balance, balance + delta, delta, delta < 0 ? 3 : 2);
      balance += delta;
    }
    const net = balance - initial;
    if (!Number.isFinite(net)) throw new RangeError("Net change must be finite.");
    add(total, 0, balance, net, 1);
  }
  return (
    <RangeBars
      options={props}
      rows={rows}
      categoryLabel={labels?.category ?? "Category"}
      metrics={[
        { label: labels?.change ?? "Change", format: formatValue },
        { label: labels?.balance ?? "Balance", format: formatValue },
      ]}
      legend={[
        { id: "up", color: 2, label: labels?.increase ?? "Increase" },
        { id: "down", color: 3, label: labels?.decrease ?? "Decrease" },
        { id: "total", color: 1, label: total },
      ]}
    />
  );
}
