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
  render(<NavigationShell logo="Rai" pages={pages} />);
  const toggle = screen.getByRole("button", { name: "Open navigation", expanded: false });
  expect(screen.queryByRole("navigation")).toBeNull();
  await user.tab();
  expect(toggle).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByRole("button", { name: "Files", current: "page" })).toHaveFocus();
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("navigation")).toBeNull();
  expect(toggle).toHaveFocus();
});

test("switching pages replaces the tabs and renders standalone content without a tablist", async () => {
  const user = userEvent.setup();
  render(<NavigationShell logo="Rai" pages={pages} defaultOpen />);
  await user.click(screen.getByRole("tab", { name: "Recent" }));
  expect(screen.getByRole("tabpanel")).toHaveTextContent("Recent files");
  await user.click(screen.getByRole("button", { name: "Open navigation" }));
  await user.click(screen.getByRole("button", { name: "Team" }));
  expect(screen.getByRole("tab", { name: "Members", selected: true })).toBeVisible();
  expect(screen.getByText("Team members")).toBeVisible();
  const team = screen.getByRole("button", { name: "Team", current: "page" });
  expect(team).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(team).toHaveFocus();
  await user.click(screen.getByRole("button", { name: "Help" }));
  expect(screen.queryByRole("tablist")).toBeNull();
  expect(screen.getByText("Help centre")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Files" }));
  await user.click(screen.getByRole("button", { name: "Close navigation" }));
  expect(screen.queryByRole("navigation")).toBeNull();
  expect(screen.getByRole("tabpanel")).toHaveTextContent("All files");
});

test("allows an app to control navigation visibility and labels", async () => {
  const user = userEvent.setup();
  let requested = false;
  const props = {
    logo: "Atlas",
    pages,
    labels: { openNavigation: "Ouvrir", main: "Accueil" },
    onOpenChange: (next: boolean) => {
      requested = next;
    },
  };
  const { rerender } = render(<NavigationShell {...props} open={false} />);
  const toggle = screen.getByRole("button", { name: "Ouvrir" });
  await user.click(toggle);
  expect(requested).toBe(true);
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  rerender(<NavigationShell {...props} open />);
  expect(screen.getByRole("navigation", { name: "Accueil" })).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Team" }));
  expect(requested).toBe(true);
  await user.keyboard("{Escape}");
  expect(requested).toBe(false);
});
test("group disclosure keeps the current page mounted", async () => {
  const user = userEvent.setup();
  render(
    <NavigationShell
      logo="Rai"
      defaultOpen
      pages={pages.map((page) => ({ ...page, group: "Workspace" }))}
    />,
  );
  const group = screen.getByRole("button", { name: "Workspace" });
  await user.click(group);
  expect(group).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByRole("button", { name: "Files" })).toBeNull();
  expect(screen.getByText("All files")).toBeVisible();
  await user.keyboard("{Enter}");
  expect(screen.getByRole("button", { name: "Files" })).toHaveAttribute("aria-current", "page");
});
