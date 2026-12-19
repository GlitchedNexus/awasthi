import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vite-plus/test";
import {
  Button,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverRoot,
  PopoverTitle,
  PopoverTrigger,
} from "../../index";

function setup() {
  const user = userEvent.setup();
  render(
    <PopoverRoot>
      <PopoverTrigger render={<Button variant="secondary" />}>About criticality</PopoverTrigger>
      <PopoverContent>
        <PopoverTitle>Criticality</PopoverTitle>
        <PopoverDescription>High criticality applications need two approvals.</PopoverDescription>
        <PopoverClose render={<Button size="sm" variant="secondary" />}>Done</PopoverClose>
      </PopoverContent>
    </PopoverRoot>,
  );
  return { user, trigger: screen.getByRole("button", { name: "About criticality" }) };
}

test("the popover is named by its title and Escape returns focus to the trigger", async () => {
  const { user, trigger } = setup();
  await user.click(trigger);
  const popover = await screen.findByRole("dialog", { name: "Criticality" });
  expect(popover).toHaveAccessibleDescription("High criticality applications need two approvals.");
  expect(trigger).toHaveAttribute("aria-expanded", "true");
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(trigger).toHaveFocus();
});

test("the close button dismisses the popover and restores focus", async () => {
  const { user, trigger } = setup();
  await user.tab();
  await user.keyboard("{Enter}");
  const done = await screen.findByRole("button", { name: "Done" });
  await user.click(done);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await waitFor(() => expect(trigger).toHaveFocus());
});
