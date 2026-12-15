import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vite-plus/test";
import { Heatmap } from "../../index";

const data = [
  { day: "Mon", hour: "09", events: 12 },
  { day: "Mon", hour: "10", events: 30 },
  { day: "Tue", hour: "09", events: null },
  { day: "Tue", hour: "10", events: 4 },
];

function Chart() {
  return (
    <Heatmap
      title="Activity by hour"
      data={data}
      x={(cell) => cell.hour}
      y={(cell) => cell.day}
      value={(cell) => cell.events}
      yLabel="Day"
    />
  );
}

test("arrow keys move across and down the grid and read each cell", async () => {
  const user = userEvent.setup();
  render(<Chart />);
  await user.tab();
  await user.tab();
  expect(screen.getByRole("group", { name: "Activity by hour" })).toHaveFocus();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByText("Mon, 09: 12")).toBeInTheDocument();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByText("Mon, 10: 30")).toBeInTheDocument();
  await user.keyboard("{ArrowDown}");
  expect(screen.getByText("Tue, 10: 4")).toBeInTheDocument();
  await user.keyboard("{Home}");
  expect(screen.getByText("Tue, 09: No data")).toBeInTheDocument();
});

test("the table view has a row per row name and a column per column name", async () => {
  const user = userEvent.setup();
  render(<Chart />);
  await user.click(screen.getByRole("button", { name: "Table view" }));
  const rows = within(screen.getByRole("table", { name: "Activity by hour" })).getAllByRole("row");
  expect(rows.map((row) => row.textContent)).toEqual(["Day0910", "Mon1230", "Tue–4"]);
});
