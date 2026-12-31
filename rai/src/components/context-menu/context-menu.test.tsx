import { render, screen, waitFor } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import userEvent from "@testing-library/user-event";
import {
  ContextMenuRoot,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuItem,
} from "../../index";
test("opens with Shift + F10 and restores focus on Escape", async () => {
  const user = userEvent.setup();
  render(
    <ContextMenuRoot>
      <ContextMenuTrigger>Project</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>Pin</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenuRoot>,
  );
  await user.tab();
  await user.keyboard("{Shift>}{F10}{/Shift}");
  expect(await screen.findByRole("menuitem", { name: "Pin" })).toBeVisible();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.getByText("Project")).toHaveFocus());
});

test("respects a cancelled shortcut and supports the dedicated menu key", async () => {
  const user = userEvent.setup();
  render(
    <ContextMenuRoot>
      <ContextMenuTrigger
        onKeyDown={(event) => {
          if (event.key === "F10") event.preventDefault();
        }}
      >
        Report
      </ContextMenuTrigger>
      <ContextMenuContent aria-label="Report actions">
        <ContextMenuItem>Export</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenuRoot>,
  );
  await user.tab();
  await user.keyboard("{Shift>}{F10}{/Shift}");
  expect(screen.queryByRole("menu")).toBeNull();
  await user.keyboard("{ContextMenu}");
  expect(await screen.findByRole("menu", { name: "Report actions" })).toBeVisible();
});
