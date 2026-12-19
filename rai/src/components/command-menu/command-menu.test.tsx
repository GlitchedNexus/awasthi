import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { test, expect, vi } from "vite-plus/test";
import { CommandMenu } from "../../index";

function setup(shortcut = true) {
  const user = userEvent.setup();
  const select = vi.fn();
  render(
    <>
      <button type="button">Workspace</button>
      <CommandMenu
        shortcut={shortcut}
        commands={[
          { id: "new", label: "New project", onSelect: () => select("new") },
          { id: "settings", label: "Open settings", onSelect: () => select("settings") },
          {
            id: "remove",
            label: "Delete project",
            disabled: true,
            onSelect: () => select("remove"),
          },
        ]}
      />
    </>,
  );
  return { user, select, trigger: screen.getByRole("button", { name: "Commands" }) };
}

test("the shortcut focuses search and Escape returns to the previously focused element", async () => {
  const { user, select } = setup();
  const origin = screen.getByRole("button", { name: "Workspace" });
  await user.click(origin);
  await user.keyboard("{Meta>}k{/Meta}");
  const input = await screen.findByRole("combobox", { name: "Search commands" });
  await waitFor(() => expect(input).toHaveFocus());
  await user.keyboard("unknown");
  expect(await screen.findByText("No matching commands")).toBeVisible();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(origin).toHaveFocus());
  expect(select).not.toHaveBeenCalled();
});

test("arrow keys and Enter run the highlighted command and restore trigger focus", async () => {
  const { user, select, trigger } = setup();
  await user.click(trigger);
  await waitFor(() => expect(screen.getByRole("combobox")).toHaveFocus());
  await user.keyboard("{ArrowDown}{Enter}");
  expect(select).toHaveBeenCalledExactlyOnceWith("settings");
  await waitFor(() => expect(trigger).toHaveFocus());
});

test("filtering, disabled items, and reopening with a fresh query", async () => {
  const { user, select, trigger } = setup(false);
  await user.keyboard("{Control>}k{/Control}");
  expect(screen.queryByRole("dialog")).toBeNull();
  await user.click(trigger);
  await waitFor(() => expect(screen.getByRole("combobox")).toHaveFocus());
  await user.keyboard("project");
  expect(screen.queryByRole("option", { name: "Open settings" })).toBeNull();
  await user.click(screen.getByRole("option", { name: "Delete project" }));
  expect(select).not.toHaveBeenCalled();
  await user.click(screen.getByRole("option", { name: "New project" }));
  expect(select).toHaveBeenCalledExactlyOnceWith("new");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await user.click(trigger);
  expect(await screen.findByRole("combobox")).toHaveValue("");
});
