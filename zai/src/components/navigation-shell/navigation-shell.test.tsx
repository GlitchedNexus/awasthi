import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vite-plus/test";
import { NavigationShell } from "../../index";

const pages = [
  {
    id: "files",
    label: "Files",
    tabs: [
      { id: "all", label: "All", pageLayout: "All files" },
      { id: "recent", label: "Recent", pageLayout: "Recent files" },
    ],
  },
  {
    id: "team",
    label: "Team",
    tabs: [{ id: "all", label: "Members", pageLayout: "Team members" }],
  },
  { id: "help", label: "Help", pageLayout: "Help centre" },
];

test("keyboard users can open, dismiss and return to the menu button", async () => {
  const user = userEvent.setup();
  render(<NavigationShell logo="Zai" pages={pages} />);
  const toggle = screen.getByRole("button", { name: "Open navigation", expanded: false });
  expect(screen.queryByRole("navigation")).toBeNull();
  await user.tab();
  expect(toggle).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByRole("button", { name: "Files", current: "page" })).toBeVisible();
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("navigation")).toBeNull();
  expect(toggle).toHaveFocus();
});

test("switching pages replaces the tabs and renders standalone content without a tablist", async () => {
  const user = userEvent.setup();
  render(<NavigationShell logo="Zai" pages={pages} defaultOpen />);
  await user.click(screen.getByRole("tab", { name: "Recent" }));
  expect(screen.getByRole("tabpanel")).toHaveTextContent("Recent files");
  await user.click(screen.getByRole("button", { name: "Team" }));
  expect(screen.getByRole("tab", { name: "Members", selected: true })).toBeVisible();
  expect(screen.getByRole("tabpanel")).toHaveTextContent("Team members");
  await user.click(screen.getByRole("button", { name: "Help" }));
  expect(screen.queryByRole("tablist")).toBeNull();
  expect(screen.getByRole("main")).toHaveTextContent("Help centre");
  await user.click(screen.getByRole("button", { name: "Files" }));
  expect(screen.getByRole("tabpanel")).toHaveTextContent("All files");
});
