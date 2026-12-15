import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vite-plus/test";
import { Checkbox } from "../../index";

test("a labelled checkbox toggles with Space and submits its checked value", async () => {
  const user = userEvent.setup();
  render(
    <form aria-label="Preferences">
      <label htmlFor="email-updates">
        <Checkbox id="email-updates" name="updates" value="yes" /> Email updates
      </label>
    </form>,
  );

  const checkbox = screen.getByRole("checkbox", { name: "Email updates" });
  await user.tab();
  expect(checkbox).toHaveFocus();
  await user.keyboard("[Space]");

  expect(checkbox).toBeChecked();
  const form = screen.getByRole<HTMLFormElement>("form", { name: "Preferences" });
  expect(new FormData(form).get("updates")).toBe("yes");
});

test("indeterminate checkbox exposes its mixed state", () => {
  render(<Checkbox indeterminate aria-label="Select all" />);

  expect(screen.getByRole("checkbox", { name: "Select all" })).toBePartiallyChecked();
});
