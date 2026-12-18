import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vite-plus/test";
import { WaterfallChart } from "../../index";
const props = {
  title: "Balance",
  locale: "en",
  category: (n: number) => (n < 0 ? "Closed" : "Opened"),
  change: (n: number) => n,
};
test("reports signed changes and balances across zero, then net change", async () => {
  const user = userEvent.setup();
  render(<WaterfallChart {...props} initial={4} data={[-7, 5]} />);
  screen.getByRole("group", { name: "Balance" }).focus();
  await user.keyboard("{Home}{ArrowRight}");
  expect(screen.getByText("Closed: Change -7, Balance -3")).toBeInTheDocument();
  await user.keyboard("{End}");
  expect(screen.getByText("Total: Change -2, Balance 2")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Table view" }));
  expect(screen.getByRole("row", { name: "Total -2 2" })).toBeVisible();
});
test("empty data omits the total", () => {
  render(<WaterfallChart {...props} data={[]} />);
  expect(screen.getByText("No data")).toBeVisible();
});
