import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vite-plus/test";
import { Switch } from "../../index";

test("a switch toggles by keyboard and label and submits only while on", async () => {
  const user = userEvent.setup();
  render(
    <form aria-label="Settings">
      <label htmlFor="sync">
        <Switch id="sync" name="sync" value="yes" /> Auto-sync
      </label>
    </form>,
  );
  const control = screen.getByRole("switch", { name: "Auto-sync" });
  const form = screen.getByRole<HTMLFormElement>("form", { name: "Settings" });
  await user.tab();
  expect(control).toHaveFocus();
  await user.keyboard("[Space]");
  expect(control).toBeChecked();
  expect(new FormData(form).get("sync")).toBe("yes");
  await user.click(screen.getByText("Auto-sync"));
  expect(control).not.toBeChecked();
  expect(new FormData(form).has("sync")).toBe(false);
});

test("a disabled switch cannot be toggled", async () => {
  const user = userEvent.setup();
  render(<Switch aria-label="Auto-sync" defaultChecked disabled />);
  const control = screen.getByRole("switch", { name: "Auto-sync" });
  await user.click(control);
  expect(control).toBeChecked();
  expect(control).toHaveAttribute("aria-disabled", "true");
});
