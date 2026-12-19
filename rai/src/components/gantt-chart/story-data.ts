// A sample project plan for Gantt stories and tests.
import type { ChartColor } from "../chart/chart-core";

export type Task = {
  id: string;
  name: string;
  team?: "Research" | "Design" | "Engineering";
  start?: string;
  end?: string;
  milestone?: boolean;
  progress?: number;
  after?: string[];
  children?: Task[];
};

export const plan: Task[] = [
  {
    id: "discovery",
    name: "Discovery",
    children: [
      {
        id: "interviews",
        name: "Customer interviews",
        team: "Research",
        start: "2026-01-05",
        end: "2026-01-16",
        progress: 1,
      },
      {
        id: "survey",
        name: "Survey analysis",
        team: "Research",
        start: "2026-01-12",
        end: "2026-01-23",
        progress: 1,
      },
      {
        id: "findings",
        name: "Findings shared",
        milestone: true,
        start: "2026-01-26",
        after: ["interviews", "survey"],
      },
    ],
  },
  {
    id: "design",
    name: "Design",
    children: [
      {
        id: "wireframes",
        name: "Wireframes",
        team: "Design",
        start: "2026-01-27",
        end: "2026-02-10",
        progress: 0.8,
        after: ["findings"],
      },
      {
        id: "visual",
        name: "Visual design",
        team: "Design",
        start: "2026-02-09",
        end: "2026-02-27",
        progress: 0.4,
        after: ["wireframes"],
      },
      {
        id: "review",
        name: "Design review",
        milestone: true,
        start: "2026-03-02",
        after: ["visual"],
      },
    ],
  },
  {
    id: "build",
    name: "Build",
    children: [
      {
        id: "frontend",
        name: "Front end",
        team: "Engineering",
        start: "2026-02-16",
        end: "2026-03-20",
        progress: 0.2,
        after: ["wireframes"],
      },
      {
        id: "migration",
        name: "Content migration",
        team: "Engineering",
        start: "2026-03-02",
        end: "2026-03-13",
        after: ["review"],
      },
      {
        id: "qa",
        name: "Quality checks",
        team: "Engineering",
        start: "2026-03-16",
        end: "2026-03-27",
        after: ["frontend", "migration"],
      },
    ],
  },
  { id: "launch", name: "Launch", milestone: true, start: "2026-03-30", after: ["qa"] },
];

const teamColor: Record<NonNullable<Task["team"]>, ChartColor> = {
  Research: 1,
  Design: 2,
  Engineering: 3,
};

const day = (text?: string) => (text ? new Date(`${text}T00:00:00Z`) : null);

export const planAccessors = {
  getItemId: (task: Task) => task.id,
  getItemLabel: (task: Task) => task.name,
  getChildren: (task: Task) => task.children,
  start: (task: Task) => day(task.start),
  end: (task: Task) => day(task.end),
  milestone: (task: Task) => task.milestone === true,
  progress: (task: Task) => task.progress,
  dependencies: (task: Task) => task.after,
  color: (task: Task) => (task.team ? teamColor[task.team] : undefined),
};

export const planLegend = Object.entries(teamColor).map(([team, color]) => ({
  id: team,
  label: team,
  color,
}));
