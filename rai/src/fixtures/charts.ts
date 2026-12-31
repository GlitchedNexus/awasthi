/** @file Deterministic datasets for chart stories and tests. */

/** Weekly deployment counts by environment for comparing grouped and stacked bars. */
export const deploymentsByWeek = [
  { week: "Week 1", production: 18, staging: 42, preview: 64 },
  { week: "Week 2", production: 22, staging: 38, preview: 71 },
  { week: "Week 3", production: 15, staging: 45, preview: 58 },
  { week: "Week 4", production: 27, staging: 51, preview: 80 },
  { week: "Week 5", production: 24, staging: 47, preview: 76 },
  { week: "Week 6", production: 31, staging: 55, preview: 88 },
];

/** Percentage above (positive) or below (negative) each team’s quarterly budget. */
export const budgetVariance = [
  { team: "Platform", variance: 12 },
  { team: "Payments", variance: -8 },
  { team: "Search", variance: 5 },
  { team: "Mobile", variance: -14 },
  { team: "Data", variance: 3 },
];

/** UTC midnight on the first day of the latency series. */
const start = Date.UTC(2026, 8, 1);

/** Daily API latency percentiles in milliseconds. The missing p99 sample on September 13 creates a gap. */
export const latencyByDay = Array.from({ length: 30 }, (_, day) => ({
  date: new Date(start + day * 86_400_000),
  p50: Math.round(120 + 18 * Math.sin(day / 3) + day * 0.8),
  p95: Math.round(310 + 45 * Math.sin(day / 4 + 1) + day * 2.1),
  p99: day === 12 ? null : Math.round(520 + 70 * Math.sin(day / 5 + 2) + day * 3),
}));

/** Monthly signup counts by acquisition channel, dated at the start of each month in UTC. */
export const signupsBySource = Array.from({ length: 12 }, (_, month) => ({
  month: new Date(Date.UTC(2026, month, 1)),
  organic: 420 + month * 38 + (month % 3) * 25,
  referral: 180 + month * 22,
  paid: 260 + Math.round(90 * Math.sin(month / 2)),
}));

/** Monday-first row order for the activity heatmap. */
export const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Hourly event counts with a weekday peak. Sunday at 03:00 is missing to distinguish no data from zero. */
export const activityByHour = weekdays.flatMap((day, dayIndex) =>
  Array.from({ length: 24 }, (_, hour) => {
    const working = dayIndex < 5 && hour >= 8 && hour <= 18;
    const base = working ? 60 + 30 * Math.sin(((hour - 8) / 10) * Math.PI) : 8 + (hour % 5);
    return {
      day,
      hour: `${hour}`.padStart(2, "0"),
      events: dayIndex === 6 && hour === 3 ? null : Math.round(base * (dayIndex < 5 ? 1 : 0.4)),
    };
  }),
);

/** Storage in bytes by file type. The catch-all segment uses the dedicated other color. */
export const storageByType = [
  { id: "images", label: "Images", value: 413_000_000 },
  { id: "video", label: "Video", value: 286_000_000 },
  { id: "documents", label: "Documents", value: 121_000_000 },
  { id: "archives", label: "Archives", value: 64_000_000 },
  { id: "other", label: "Other", value: 18_000_000, color: "other" as const },
];
