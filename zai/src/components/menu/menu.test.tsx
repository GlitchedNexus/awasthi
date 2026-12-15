import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vite-plus/test";
import {
  Button,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuRoot,
  MenuSeparator,
  MenuTrigger,
} from "../../index";

function setup() {
  const user = userEvent.setup();
  const action = vi.fn();
  render(
    <MenuRoot>
      <MenuTrigger render={<Button variant="secondary" />}>Application actions</MenuTrigger>
      <MenuContent>
        <MenuGroup>
          <MenuGroupLabel>Review</MenuGroupLabel>
          <MenuItem onClick={() => action("approve")}>Approve</MenuItem>
          <MenuItem disabled onClick={() => action("reopen")}>
            Reopen
          </MenuItem>
        </MenuGroup>
        <MenuSeparator />
        <MenuItem tone="danger" onClick={() => action("suspend")}>
          Suspend
        </MenuItem>
      </MenuContent>
    </MenuRoot>,
  );
  return { user, action, trigger: screen.getByRole("button", { name: "Application actions" }) };
}

test("keyboard opens the menu, ignores disabled items, runs the action, and restores focus", async () => {
  const { user, action, trigger } = setup();
  await user.tab();
  expect(trigger).toHaveFocus();
  await user.keyboard("{Enter}");
  const menu = await screen.findByRole("menu");
  await waitFor(() => expect(menu).toContainElement(document.activeElement as HTMLElement));
  await user.keyboard("{ArrowDown}");
  const reopen = screen.getByRole("menuitem", { name: "Reopen" });
  await waitFor(() => expect(reopen).toHaveFocus());
  expect(reopen).toHaveAttribute("aria-disabled", "true");
  await user.keyboard("{Enter}");
  expect(action).not.toHaveBeenCalled();
  await user.keyboard("{ArrowDown}");
  await waitFor(() => expect(screen.getByRole("menuitem", { name: "Suspend" })).toHaveFocus());
  expect(screen.getByRole("menuitem", { name: "Suspend" })).toHaveAttribute("data-tone", "danger");
  await user.keyboard("{Enter}");
  expect(action).toHaveBeenCalledExactlyOnceWith("suspend");
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  await waitFor(() => expect(trigger).toHaveFocus());
});

test("Escape closes the menu without running an action", async () => {
  const { user, action, trigger } = setup();
  await user.click(trigger);
  expect(await screen.findByRole("group", { name: "Review" })).toBeVisible();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  expect(trigger).toHaveFocus();
  expect(action).not.toHaveBeenCalled();
});
