// Sample data for chart stories and tests.

export const deploymentsByWeek = [
  { week: "Week 1", production: 18, staging: 42, preview: 64 },
  { week: "Week 2", production: 22, staging: 38, preview: 71 },
  { week: "Week 3", production: 15, staging: 45, preview: 58 },
  { week: "Week 4", production: 27, staging: 51, preview: 80 },
  { week: "Week 5", production: 24, staging: 47, preview: 76 },
  { week: "Week 6", production: 31, staging: 55, preview: 88 },
];

export const requestsByRegion = [
  { region: "Europe West", requests: 48_200 },
  { region: "US East", requests: 41_900 },
  { region: "Asia Pacific", requests: 27_300 },
  { region: "US West", requests: 22_800 },
  { region: "South America", requests: 9_400 },
];

export const budgetVariance = [
  { team: "Platform", variance: 12 },
  { team: "Payments", variance: -8 },
  { team: "Search", variance: 5 },
  { team: "Mobile", variance: -14 },
  { team: "Data", variance: 3 },
];

const start = Date.UTC(2026, 8, 1);
export const latencyByDay = Array.from({ length: 30 }, (_, day) => ({
  date: new Date(start + day * 86_400_000),
  p50: Math.round(120 + 18 * Math.sin(day / 3) + day * 0.8),
  p95: Math.round(310 + 45 * Math.sin(day / 4 + 1) + day * 2.1),
  p99: day === 12 ? null : Math.round(520 + 70 * Math.sin(day / 5 + 2) + day * 3),
}));

export const signupsBySource = Array.from({ length: 12 }, (_, month) => ({
  month: new Date(Date.UTC(2026, month, 1)),
  organic: 420 + month * 38 + (month % 3) * 25,
  referral: 180 + month * 22,
  paid: 260 + Math.round(90 * Math.sin(month / 2)),
}));

export const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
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

export const storageByType = [
  { id: "images", label: "Images", value: 413_000_000 },
  { id: "video", label: "Video", value: 286_000_000 },
  { id: "documents", label: "Documents", value: 121_000_000 },
  { id: "archives", label: "Archives", value: 64_000_000 },
  { id: "other", label: "Other", value: 18_000_000, color: "other" as const },
];

export const builds = Array.from({ length: 60 }, (_, index) => {
  const files = 4 + ((index * 17) % 97);
  const seconds = Math.round(10 + files * 0.48 + ((index * 13) % 31) + 8 * Math.sin(index));
  return { name: `Build #${7420 + index}`, files, seconds };
});
export const queueChanges = [
  { step: "Opened", change: 32 },
  { step: "Fixed", change: -24 },
  { step: "Reopened", change: 8 },
  { step: "Closed", change: -15 },
];
