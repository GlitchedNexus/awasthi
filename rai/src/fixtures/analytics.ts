/** @file Sample data shared by the engineering dashboard and individual chart examples. */

/** Regional request totals in descending order for comparing traffic across regions. */
export const requestsByRegion = [
  { region: "Europe West", requests: 48_200 },
  { region: "US East", requests: 41_900 },
  { region: "Asia Pacific", requests: 27_300 },
  { region: "US West", requests: 22_800 },
  { region: "South America", requests: 9_400 },
];

/** The scatter plot and histogram use the same 60 builds. Duration in seconds varies with file count. */
export const builds = Array.from({ length: 60 }, (_, index) => {
  const files = 4 + ((index * 17) % 97);
  const seconds = Math.round(10 + files * 0.48 + ((index * 13) % 31) + 8 * Math.sin(index));
  return { name: `Build #${7420 + index}`, files, seconds };
});

/** Ordered changes to the issue backlog. The waterfall chart supplies the starting count separately. */
export const queueChanges = [
  { step: "Opened", change: 32 },
  { step: "Fixed", change: -24 },
  { step: "Reopened", change: 8 },
  { step: "Closed", change: -15 },
];
