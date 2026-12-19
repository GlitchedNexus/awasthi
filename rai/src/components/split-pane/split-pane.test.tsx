import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vite-plus/test";
import userEvent from "@testing-library/user-event";
import { SplitPane } from "../../index";
test("arrow keys resize and Home and End reach the limits", async () => {
  const user = userEvent.setup();
  render(<SplitPane label="Files" primary="List" secondary="Preview" defaultSize={35} />);
  const handle = screen.getByRole("separator", { name: "Files" });
  await user.tab();
  expect(handle).toHaveFocus();
  await user.keyboard("{ArrowRight}");
  expect(handle).toHaveAttribute("aria-valuenow", "40");
  await user.keyboard("{Home}{ArrowLeft}");
  expect(handle).toHaveAttribute("aria-valuenow", "15");
  await user.keyboard("{End}{ArrowRight}");
  expect(handle).toHaveAttribute("aria-valuenow", "85");
});
test("controlled width waits for the parent", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(
    <SplitPane label="Files" primary="List" secondary="Preview" size={45} onSizeChange={change} />,
  );
  await user.tab();
  await user.keyboard("{ArrowLeft}");
  expect(change).toHaveBeenCalledWith(40);
  expect(screen.getByRole("separator")).toHaveAttribute("aria-valuenow", "45");
});
