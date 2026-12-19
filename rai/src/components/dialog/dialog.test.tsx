import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vite-plus/test";
import {
  Button,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from "../../index";

test("dialog has an accessible name and Escape restores focus to the trigger", async () => {
  const user = userEvent.setup();
  render(
    <DialogRoot>
      <DialogTrigger render={<Button />}>Edit profile</DialogTrigger>
      <DialogContent>
        <DialogTitle>Edit your profile</DialogTitle>
        <DialogDescription>Change your display name.</DialogDescription>
        <DialogClose render={<Button variant="secondary" />}>Close</DialogClose>
      </DialogContent>
    </DialogRoot>,
  );

  const trigger = screen.getByRole("button", { name: "Edit profile" });
  await user.click(trigger);
  const dialog = await screen.findByRole("dialog", { name: "Edit your profile" });
  expect(dialog).toHaveAccessibleDescription("Change your display name.");
  await waitFor(() => expect(screen.getByRole("button", { name: "Close" })).toHaveFocus());
  await user.keyboard("{Escape}");

  await waitFor(() => expect(dialog).not.toBeInTheDocument());
  await waitFor(() => expect(trigger).toHaveFocus());
});
