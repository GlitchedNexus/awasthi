import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vite-plus/test";
import { DonutChart } from "../../index";

const props = {
  title: "Traffic",
  locale: "en",
  category: (n: number) => (n === 3 ? "Direct" : "Search"),
  value: (n: number) => n,
};
test("keeps input order and exposes shares through the keyboard and table", async () => {
  const user = userEvent.setup();
  render(<DonutChart {...props} data={[1, 3]} />);
  screen.getByRole("group", { name: "Traffic" }).focus();
  await user.keyboard("{Home}");
  expect(screen.getByText("Search: Value 1, Share 25%")).toBeInTheDocument();
  await user.keyboard("{End}");
  expect(screen.getByText("Direct: Value 3, Share 75%")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Table view" }));
  expect(
    within(screen.getByRole("table", { name: "Traffic" })).getByRole("row", {
      name: "Direct 3 75%",
    }),
  ).toBeVisible();
});
test("an all-zero series has no distribution", () => {
  render(<DonutChart {...props} data={[0]} empty="No requests" />);
  expect(screen.getByText("No requests")).toBeVisible();
  expect(screen.queryByRole("group")).toBeNull();
});
test("rejects negative slices", () => {
  expect(() => render(<DonutChart {...props} data={[-1]} />)).toThrow(/nonnegative/);
});

test("rejects invalid amounts and more than eight categories", () => {
  expect(() => render(<DonutChart {...props} data={[NaN]} />)).toThrow(/finite/);
  expect(() => render(<DonutChart {...props} data={Array(9).fill(1)} />)).toThrow(/eight/);
});

test("retains zero categories in a nonempty distribution", () => {
  render(<DonutChart {...props} data={[3, 0]} defaultView="table" />);
  expect(screen.getByRole("row", { name: "Search 0 0%" })).toBeVisible();
  expect(screen.getByRole("row", { name: "Direct 3 100%" })).toBeVisible();
});
