import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vite-plus/test";
import { Radio, RadioGroup } from "../../index";

test("arrow keys skip disabled options and submit only the selected value", async () => {
  const user = userEvent.setup();
  render(
    <form aria-label="Settings">
      <RadioGroup aria-label="Visibility" name="visibility" defaultValue="private">
        <label htmlFor="private">
          <Radio id="private" value="private" /> Private
        </label>
        <label htmlFor="team">
          <Radio id="team" value="team" disabled /> Team
        </label>
        <label htmlFor="everyone">
          <Radio id="everyone" value="everyone" /> Everyone
        </label>
      </RadioGroup>
    </form>,
  );
  const group = within(screen.getByRole("radiogroup", { name: "Visibility" }));
  const initial = group.getByRole("radio", { name: "Private" });
  const last = group.getByRole("radio", { name: "Everyone" });
  await user.tab();
  expect(initial).toHaveFocus();
  await user.keyboard("{ArrowDown}");
  expect(last).toHaveFocus();
  expect(last).toBeChecked();
  expect(initial).not.toBeChecked();
  const form = screen.getByRole<HTMLFormElement>("form", { name: "Settings" });
  expect(new FormData(form).getAll("visibility")).toEqual(["everyone"]);
  await user.click(screen.getByText("Private"));
  expect(initial).toBeChecked();
});
