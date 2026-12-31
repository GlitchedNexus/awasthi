import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vite-plus/test";
import { BarChart } from "../../index";
import { deploymentsByWeek } from "../../fixtures/charts";

type Week = (typeof deploymentsByWeek)[number];
const series = [
  { id: "production", label: "Production", value: (row: Week) => row.production },
  { id: "staging", label: "Staging", value: (row: Week) => row.staging },
];

function Chart(props: { stacked?: boolean; data?: readonly Week[] }) {
  return (
    <BarChart
      title="Deployments by environment"
      data={props.data ?? deploymentsByWeek}
      category={(row) => row.week}
      categoryLabel="Week"
      series={series}
      stacked={props.stacked}
      locale="en"
    />
  );
}

test("arrow keys read each category's values aloud, one tab stop for the whole chart", async () => {
  const user = userEvent.setup();
  render(<Chart />);
  await user.tab();
  expect(screen.getByRole("button", { name: "Table view" })).toHaveFocus();
  await user.tab();
  const plot = screen.getByRole("group", { name: "Deployments by environment" });
  expect(plot).toHaveFocus();
  expect(plot).toHaveAccessibleDescription("Use the arrow keys to read each value.");

  await user.keyboard("{ArrowRight}");
  expect(screen.getByText("Week 1: Production 18, Staging 42")).toBeInTheDocument();
  await user.keyboard("{End}");
  expect(screen.getByText("Week 6: Production 31, Staging 55")).toBeInTheDocument();
  await user.keyboard("{ArrowLeft}");
  expect(screen.getByText("Week 5: Production 24, Staging 47")).toBeInTheDocument();
  await user.keyboard("{Escape}");
  expect(screen.queryByText(/Week 5:/)).not.toBeInTheDocument();
});

test("a stacked chart announces and tabulates each category's total", async () => {
  const user = userEvent.setup();
  render(<Chart stacked />);
  await user.tab();
  await user.tab();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByText("Week 1: Production 18, Staging 42, Total 60")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Table view" }));
  expect(screen.getByRole("button", { name: "Table view" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const table = screen.getByRole("table", { name: "Deployments by environment" });
  const headers = within(table)
    .getAllByRole("columnheader")
    .map((header) => header.textContent);
  expect(headers).toEqual(["Week", "Production", "Staging", "Total"]);
  expect(within(table).getByRole("row", { name: /Week 6/ })).toHaveTextContent("Week 6315586");
  expect(
    screen.queryByRole("group", { name: "Deployments by environment" }),
  ).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Table view" }));
  expect(screen.getByRole("group", { name: "Deployments by environment" })).toBeInTheDocument();
});

test("a legend names each series, and an empty chart says why", () => {
  const { rerender } = render(<Chart />);
  const legend = screen.getByRole("list");
  expect(
    within(legend)
      .getAllByRole("listitem")
      .map((item) => item.textContent),
  ).toEqual(["Production", "Staging"]);
  rerender(<Chart data={[]} />);
  expect(screen.getByText("No data to show")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Table view" })).not.toBeInTheDocument();
});

test("a ninth series is refused instead of cycling colors", () => {
  const many = Array.from({ length: 9 }, (_, index) => ({
    id: `s${index}`,
    label: `Series ${index}`,
    value: () => index,
  }));
  expect(() =>
    render(<BarChart title="Too many" data={[{}]} category={() => "A"} series={many} />),
  ).toThrow(/at most 8 series/);
});
