import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vite-plus/test";
import { Histogram } from "../../index";

test("counts interior edges on the right and includes the maximum once", async () => {
  const user = userEvent.setup();
  render(<Histogram title="Time" data={[4, 0, 1, 2, 2, NaN, Infinity]} bins={2} locale="en" />);
  screen.getByRole("group", { name: "Time" }).focus();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByText("[0, 2): Count 2")).toBeInTheDocument();
  await user.keyboard("{End}");
  expect(screen.getByText("[2, 4]: Count 3")).toBeInTheDocument();
  await user.keyboard("{Escape}");
  expect(screen.queryByText("[2, 4]: Count 3")).toBeNull();
});
test("constant samples share one bin", () => {
  render(<Histogram title="Retries" data={[5, 5, 5]} defaultView="table" />);
  expect(screen.getAllByRole("row")).toHaveLength(2);
  expect(screen.getByRole("row", { name: "5 3" })).toBeVisible();
});
test("invalid bin counts fail explicitly", () => {
  expect(() => render(<Histogram title="Time" data={[1]} bins={0} />)).toThrow(/bins/);
});
