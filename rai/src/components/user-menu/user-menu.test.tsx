import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vite-plus/test";
import { UserMenu, MenuItem } from "../../index";
test("account menu closes on Escape and restores focus", async () => {
  const user = userEvent.setup();
  render(
    <UserMenu name="Mira Chen">
      <MenuItem>Profile</MenuItem>
    </UserMenu>,
  );
  const trigger = screen.getByRole("button", { name: "MC, Account, Mira Chen" });
  await user.click(trigger);
  expect(await screen.findByRole("menuitem", { name: "Profile" })).toBeVisible();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  expect(trigger).toHaveFocus();
});

test("a disabled account trigger cannot open the menu", async () => {
  const user = userEvent.setup();
  render(
    <UserMenu disabled name="Mira Chen" label="Compte">
      <MenuItem>Profile</MenuItem>
    </UserMenu>,
  );
  const trigger = screen.getByRole("button", { name: "MC, Compte, Mira Chen" });
  expect(trigger).toBeDisabled();
  await user.click(trigger);
  expect(screen.queryByRole("menu")).toBeNull();
});
