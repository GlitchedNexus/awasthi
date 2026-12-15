import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vite-plus/test";
import { GanttChart, type GanttChartProps } from "../../index";
import { plan, planAccessors, type Task } from "./story-data";

function Plan(props: Partial<GanttChartProps<Task>>) {
  return (
    <GanttChart
      title="Website relaunch"
      items={plan}
      {...planAccessors}
      locale="en"
      timeZone="UTC"
      today={new Date(Date.UTC(2026, 1, 18))}
      {...props}
    />
  );
}

/** The row whose first cell is exactly this name. */
const row = (name: string) => {
  const found = screen
    .getAllByRole("row")
    .find((each) => within(each).queryAllByRole("gridcell")[0]?.textContent === name);
  if (!found) throw new Error(`No row named ${name}`);
  return found;
};
const cells = (name: string) =>
  within(row(name))
    .getAllByRole("gridcell")
    .map((cell) => cell.textContent);
const arrows = (container: HTMLElement) =>
  [...container.querySelectorAll("[data-dependency]")].map((path) =>
    path.getAttribute("data-dependency"),
  );

test("each task reads its dates, duration and progress from its row", () => {
  render(<Plan />);
  expect(screen.getByRole("treegrid", { name: "Website relaunch" })).toBeInTheDocument();
  expect(cells("Wireframes")).toEqual([
    "Wireframes",
    "Jan 27, 2026",
    "Feb 10, 2026",
    "Duration 15 days, Done 80%, Depends on Findings shared",
  ]);
  expect(cells("Findings shared")[3]).toBe(
    "Date Jan 26, 2026, Depends on Customer interviews, Survey analysis",
  );
  // A group without dates of its own spans its tasks.
  expect(cells("Design").slice(1, 3)).toEqual(["Jan 27, 2026", "Mar 2, 2026"]);
});

test("closing a group hides its rows, bars and the arrows that touch them", async () => {
  const user = userEvent.setup();
  const { container } = render(<Plan />);
  expect(arrows(container)).toContain("wireframes>visual");
  expect(arrows(container)).toContain("findings>wireframes");

  await user.tab();
  expect(row("Discovery")).toHaveFocus();
  await user.keyboard("{ArrowLeft}");
  expect(row("Discovery")).toHaveAttribute("aria-expanded", "false");
  expect(() => row("Findings shared")).toThrow();
  expect(container.querySelector('[data-gantt-bar="interviews"]')).toBeNull();
  expect(arrows(container)).not.toContain("findings>wireframes");
  expect(arrows(container)).toContain("wireframes>visual");
});

test("focusing a row shows its details beside the bar", async () => {
  const user = userEvent.setup();
  const { container } = render(<Plan />);
  await user.tab();
  await user.keyboard("{ArrowDown}");
  const tooltip = container.querySelector(".zai-gantt-tooltip");
  expect(tooltip).toHaveTextContent("Customer interviews");
  expect(tooltip).toHaveTextContent("Duration12 days");
  expect(container.querySelector('[data-gantt-bar="interviews"]')).toHaveAttribute(
    "data-active",
    "true",
  );
  await user.tab();
  expect(container.querySelector(".zai-gantt-tooltip")).toBeNull();
});

test("the timeline marks today and labels its scale for the zoom", () => {
  const { container, rerender } = render(<Plan />);
  const scale = container.querySelector(".zai-gantt-scale")!;
  expect(scale).toHaveTextContent("January 2026");
  expect(scale).toHaveTextContent("Feb 16");
  expect(
    within(container.querySelector(".zai-gantt-scale")!).getByText("Today"),
  ).toBeInTheDocument();
  rerender(<Plan zoom="quarter" />);
  expect(container.querySelector(".zai-gantt-scale")).toHaveTextContent("Q1");
  rerender(<Plan zoom="day" />);
  expect(container.querySelectorAll(".zai-gantt-weekend").length).toBeGreaterThan(20);
});

test("Enter runs the item action", async () => {
  const user = userEvent.setup();
  const opened: string[] = [];
  render(<Plan onItemAction={(task) => opened.push(task.id)} />);
  await user.tab();
  await user.keyboard("{End}{Enter}");
  expect(opened).toEqual(["launch"]);
});

test("the timeline header drops the table's cell padding, so its dates sit over the bars", () => {
  const { container } = render(<Plan />);
  // Layout is checked in a browser; here the header must carry the class that removes padding.
  const header = container.querySelector(".zai-gantt-scale")!.closest("th");
  expect(header).toHaveClass("zai-gantt-timeline");
  expect(container.querySelector('[data-tier="bottom"]')).toHaveTextContent("Jan 5");
});
