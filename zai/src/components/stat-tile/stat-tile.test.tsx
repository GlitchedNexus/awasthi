import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { Sparkline, StatTile } from "../../index";

test("a figure pairs its label and value, and large values turn compact", () => {
  render(<StatTile label="Requests today" value={12_940_000} locale="en" />);
  expect(screen.getByRole("term")).toHaveTextContent("Requests today");
  expect(screen.getByRole("definition")).toHaveTextContent("12.9M");
});

test("a delta reads its sign and period, and its tone follows which direction is good", () => {
  const { rerender } = render(
    <StatTile
      label="Active workspaces"
      value={1284}
      locale="en"
      delta={{ value: 0.12, label: "vs last week", format: { style: "percent" } }}
    />,
  );
  const [value, delta] = screen.getAllByRole("definition");
  expect(value).toHaveTextContent("1,284");
  expect(delta).toHaveTextContent("+12%vs last week");
  expect(delta).toHaveAttribute("data-tone", "good");

  rerender(
    <StatTile
      label="Failed jobs"
      value={37}
      locale="en"
      delta={{ value: 9, label: "vs yesterday", goodWhen: "down" }}
    />,
  );
  expect(screen.getAllByRole("definition")[1]).toHaveAttribute("data-tone", "bad");
});

test("a trend is named when described and hidden when decorative", () => {
  const { rerender } = render(
    <Sparkline values={[1, 3, 2, 5]} label="Up from 1 to 5 over 4 days" />,
  );
  expect(screen.getByRole("img", { name: "Up from 1 to 5 over 4 days" })).toBeInTheDocument();
  rerender(<Sparkline values={[1, 3, 2, 5]} />);
  expect(screen.queryByRole("img")).not.toBeInTheDocument();
});
