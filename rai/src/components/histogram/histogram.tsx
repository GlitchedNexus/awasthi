import { numberFormatter, type ChartColor } from "../chart/chart-core";
import type { FigureOptions } from "../chart/interactive-figure";
import { RangeBars } from "../chart/range-bars";

export type HistogramProps = FigureOptions & {
  data: readonly number[];
  /** Equal-width bins. The rightmost bin includes its upper boundary. */
  bins?: number;
  rangeLabel?: string;
  countLabel?: string;
  formatValue?: (value: number) => string;
  color?: ChartColor;
};

export function Histogram(props: HistogramProps) {
  const {
    data,
    bins = 10,
    color = 1,
    rangeLabel = "Range",
    countLabel = "Count",
    formatValue = numberFormatter(props.locale, { maximumSignificantDigits: 12 }),
  } = props;
  if (!Number.isInteger(bins) || bins < 1 || bins > 100)
    throw new RangeError("Choose an integer from 1 to 100 bins.");
  const values = data.filter(Number.isFinite);
  const min = values.reduce((a, b) => Math.min(a, b), Infinity);
  const max = values.reduce((a, b) => Math.max(a, b), -Infinity);
  const count = values.length === 0 ? 0 : min === max ? 1 : bins;
  const span = max - min;
  const edges = Array.from({ length: count + 1 }, (_, i) => {
    if (i === count) return max;
    const fraction = i / count;
    // Opposite finite extremes can overflow on subtraction. Interpolate the endpoints instead.
    return Number.isFinite(span) ? min + span * fraction : min * (1 - fraction) + max * fraction;
  });
  const counts = Array<number>(count).fill(0);
  for (const value of values) {
    // Upper bound search assigns exact interior boundaries to the bin on the right.
    let low = 0,
      high = count;
    while (high - low > 1) {
      const mid = Math.floor((low + high) / 2);
      if (value < edges[mid]!) high = mid;
      else low = mid;
    }
    counts[low] = counts[low]! + 1;
  }
  const rows = counts.map((end, i) => ({
    label:
      min === max
        ? formatValue(min)
        : `[${formatValue(edges[i]!)}, ${formatValue(edges[i + 1]!)}${i === count - 1 ? "]" : ")"}`,
    start: 0,
    end,
    color,
    values: [end],
  }));
  return (
    <RangeBars
      options={props}
      boundaries={count === 0 ? [] : min === max ? [formatValue(min)] : edges.map(formatValue)}
      rows={rows}
      categoryLabel={rangeLabel}
      metrics={[{ label: countLabel, format: numberFormatter(props.locale) }]}
    />
  );
}
