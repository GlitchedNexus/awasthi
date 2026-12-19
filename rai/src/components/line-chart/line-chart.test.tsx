import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vite-plus/test";
import { LineChart } from "../../index";

const data = [
  { day: new Date(Date.UTC(2026, 8, 1)), p50: 120, p95: 310 },
  { day: new Date(Date.UTC(2026, 8, 2)), p50: 132, p95: null },
  { day: new Date(Date.UTC(2026, 8, 3)), p50: 128, p95: 344 },
];

function Chart({ area }: { area?: boolean | "stacked" }) {
  return (
    <LineChart
      title="API latency"
      data={data}
      x={(row) => row.day}
      series={[
        { id: "p50", label: "p50", value: (row) => row.p50 },
        { id: "p95", label: "p95", value: (row) => row.p95 },
      ]}
      area={area}
      formatValue={(value) => `${value} ms`}
      locale="en"
      timeZone="UTC"
    />
  );
}

test("arrow keys move along the dates and read every series, including gaps", async () => {
  const user = userEvent.setup();
  render(<Chart />);
  await user.tab();
  await user.tab();
  expect(screen.getByRole("group", { name: "API latency" })).toHaveFocus();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByText("Sep 1, 2026: p50 120 ms, p95 310 ms")).toBeInTheDocument();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByText("Sep 2, 2026: p50 132 ms, p95 –")).toBeInTheDocument();
  await user.keyboard("{Home}");
  expect(screen.getByText(/^Sep 1, 2026/, { selector: "[aria-live]" })).toBeInTheDocument();
});

test("moving focus away clears the announcement", async () => {
  const user = userEvent.setup();
  render(<Chart />);
  await user.tab();
  await user.tab();
  await user.keyboard("{End}");
  const live = (text: RegExp) => screen.queryByText(text, { selector: "[aria-live]" });
  expect(live(/^Sep 3, 2026/)).toBeInTheDocument();
  await user.tab({ shift: true });
  expect(live(/^Sep 3, 2026/)).not.toBeInTheDocument();
});

test("stacked areas add a total, and the table lists each date", async () => {
  const user = userEvent.setup();
  render(<Chart area="stacked" />);
  await user.tab();
  await user.tab();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByText("Sep 1, 2026: p50 120 ms, p95 310 ms, Total 430 ms")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Table view" }));
  const rows = within(screen.getByRole("table", { name: "API latency" })).getAllByRole("row");
  expect(rows.map((row) => row.textContent)).toEqual([
    "Datep50p95",
    "Sep 1, 2026120 ms310 ms",
    "Sep 2, 2026132 ms–",
    "Sep 3, 2026128 ms344 ms",
  ]);
});
