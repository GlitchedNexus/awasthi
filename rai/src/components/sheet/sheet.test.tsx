import { render, screen, waitFor } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import userEvent from "@testing-library/user-event";
import {
  SheetRoot,
  SheetTrigger,
  SheetContent,
  SheetTitle,
  SheetDescription,
  SheetClose,
  Button,
} from "../../index";
test("the sheet names the panel, focuses its action and returns focus on Escape", async () => {
  const user = userEvent.setup();
  render(
    <SheetRoot>
      <SheetTrigger render={<Button />}>Details</SheetTrigger>
      <SheetContent side="left">
        <SheetTitle>Atlas</SheetTitle>
        <SheetDescription>Project details</SheetDescription>
        <SheetClose render={<Button />}>Close</SheetClose>
      </SheetContent>
    </SheetRoot>,
  );
  const trigger = screen.getByRole("button", { name: "Details" });
  await user.click(trigger);
  const panel = await screen.findByRole("dialog", { name: "Atlas" });
  expect(panel).toHaveAccessibleDescription("Project details");
  expect(panel).toHaveAttribute("data-side", "left");
  await waitFor(() => expect(screen.getByRole("button", { name: "Close" })).toHaveFocus());
  await user.keyboard("{Escape}");
  await waitFor(() => expect(trigger).toHaveFocus());
  expect(panel).not.toBeInTheDocument();
});
