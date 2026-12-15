import { useEffect, useRef, useState, type KeyboardEvent } from "react";

/** A chart color slot. Slots 1–8 follow the order in tokens.css; "other" is the gray for folded series. */
export type ChartColor = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | "other";

export type ChartSeries<Datum> = {
  id: string;
  label: string;
  value: (datum: Datum) => number | null | undefined;
  /**
   * Pin the series to a color slot. Without it, series take slots in array order. Pin colors
   * when filters can remove series, so the remaining series keep their colors.
   */
  color?: ChartColor;
};

export type ResolvedSeries<Datum> = ChartSeries<Datum> & { color: ChartColor };

export type ChartReference = { label: string; value: number };

export const MAX_SERIES = 8;

export function resolveSeries<Datum>(
  series: readonly ChartSeries<Datum>[],
): ResolvedSeries<Datum>[] {
  if (series.length > MAX_SERIES) {
    throw new Error(
      `A chart shows at most ${MAX_SERIES} series. Fold the rest into an "Other" series or use small multiples.`,
    );
  }
  return series.map((entry, index) => ({
    ...entry,
    color: entry.color ?? ((index + 1) as ChartColor),
  }));
}

export const chartColor = (color: ChartColor) => `var(--zai-chart-${color})`;
export const chartInk = (color: ChartColor) => `var(--zai-chart-on-${color})`;

export function valueOf<Datum>(series: ChartSeries<Datum>, datum: Datum) {
  const value = series.value(datum);
  return value == null || Number.isNaN(value) ? null : value;
}

export function numberFormatter(locale?: string, options?: Intl.NumberFormatOptions) {
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 2, ...options });
  return (value: number) => format.format(value);
}

/** Axis ticks stay in full under 10,000 and turn compact on an axis that reaches it. */
export function axisFormatter(
  domain: readonly number[],
  locale?: string,
  options?: Intl.NumberFormatOptions,
) {
  const largest = Math.max(...domain.map(Math.abs));
  return numberFormatter(locale, largest >= 10_000 ? { notation: "compact", ...options } : options);
}

/** Approximate width of a 12px label. Charts use it for margins only; nothing is clipped. */
export const textWidth = (text: string) => text.length * 7;

/** Measures an element's inline size. Server rendering and the first paint use the fallback. */
export function useElementWidth<Element extends HTMLElement>(fallback: number) {
  const ref = useRef<Element>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry?.contentRect.width ?? 0);
      if (next > 0) setWidth(next);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/**
 * One tab stop per chart. Arrow keys move the active position, Home and End jump to the ends,
 * and Escape clears it. Pointer movement sets the same position, so hover and focus show the
 * same details.
 */
export function useChartCursor(count: number) {
  const [active, setActive] = useState<number | null>(null);
  const current = active != null && active < count ? active : null;

  function onKeyDown(event: KeyboardEvent) {
    if (!count) return;
    const last = count - 1;
    const keys: Record<string, () => number | null> = {
      ArrowRight: () => (current == null ? 0 : Math.min(current + 1, last)),
      ArrowDown: () => (current == null ? 0 : Math.min(current + 1, last)),
      ArrowLeft: () => (current == null ? last : Math.max(current - 1, 0)),
      ArrowUp: () => (current == null ? last : Math.max(current - 1, 0)),
      Home: () => 0,
      End: () => last,
      Escape: () => null,
    };
    const move = keys[event.key];
    if (!move) return;
    event.preventDefault();
    setActive(move());
  }

  return {
    active: current,
    setActive,
    plotProps: {
      tabIndex: 0,
      onKeyDown,
      onBlur: () => setActive(null),
      onPointerLeave: () => setActive(null),
    },
  };
}

/** Index of the position nearest to `target`, for positions in ascending order. */
export function nearestIndex(positions: readonly number[], target: number) {
  let best = 0;
  let distance = Infinity;
  positions.forEach((position, index) => {
    if (Math.abs(position - target) < distance) {
      distance = Math.abs(position - target);
      best = index;
    }
  });
  return best;
}

export const DAY = 86_400_000;

/** A value on a chart's x axis. */
export type ChartX = Date | number | string;

/**
 * Short labels for axes and long labels for details. Dates show a time of day only when they
 * carry one in `timeZone`; numbers and strings pass through.
 */
export function dateFormats(values: readonly ChartX[], locale?: string, timeZone?: string) {
  const dates = values.filter((value): value is Date => value instanceof Date);
  const times = dates.map(Number);
  const span = times.length ? Math.max(...times) - Math.min(...times) : 0;
  // Show a time of day only when the dates carry one, in the zone the labels use.
  const clock = new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  });
  const hasTime = dates.some((date) => clock.format(date) !== "00:00");
  const short = new Intl.DateTimeFormat(
    locale,
    span > 300 * DAY
      ? { month: "short", year: "numeric", timeZone }
      : hasTime && span <= 2 * DAY
        ? { hour: "numeric", minute: "2-digit", timeZone }
        : { month: "short", day: "numeric", timeZone },
  );
  const long = new Intl.DateTimeFormat(
    locale,
    hasTime
      ? { dateStyle: "medium", timeStyle: "short", timeZone }
      : { dateStyle: "medium", timeZone },
  );
  const number = numberFormatter(locale);
  const text = (formatter: Intl.DateTimeFormat) => (value: ChartX) =>
    value instanceof Date
      ? formatter.format(value)
      : typeof value === "number"
        ? number(value)
        : value;
  return { short: text(short), long: text(long), hasTime };
}
