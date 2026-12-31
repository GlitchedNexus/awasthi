import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vite-plus/test";
import { ScatterChart } from "../../index";

test("ignores incomplete pairs and preserves coincident points in keyboard and table views", async () => {
  const user = userEvent.setup();
  render(
    <ScatterChart
      title="Runs"
      xLabel="Files"
      yLabel="Time"
      data={[1, 2, 3, 4]}
      x={(n) => (n === 1 ? null : 2)}
      y={(n) => (n === 2 ? Infinity : -4)}
      category={(n) => "Run " + n}
      formatY={(n) => n + "s"}
    />,
  );
  screen.getByRole("group", { name: "Runs" }).focus();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByText("Run 3: Files 2, Time -4s")).toBeInTheDocument();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByText("Run 4: Files 2, Time -4s")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Table view" }));
  expect(screen.getAllByRole("row")).toHaveLength(3);
  expect(screen.getByRole("row", { name: "Run 4 2 -4s" })).toBeVisible();
});

test("removes the plot and table controls when filtering leaves no complete pairs", () => {
  const props = {
    title: "Runs",
    xLabel: "Files",
    yLabel: "Time",
    category: String,
    x: (n: number) => n,
    y: (n: number) => (n > 0 ? n : null),
  };
  const { rerender } = render(<ScatterChart {...props} data={[2]} defaultView="table" />);
  expect(screen.getByRole("row", { name: "2 2 2" })).toBeVisible();
  rerender(<ScatterChart {...props} data={[0, Infinity, NaN]} empty="No complete runs" />);
  expect(screen.getByText("No complete runs")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Table view" })).toBeNull();
  expect(screen.queryByRole("group")).toBeNull();
  rerender(<ScatterChart {...props} data={[3]} />);
  expect(screen.getByRole("row", { name: "3 3 3" })).toBeVisible();
});
