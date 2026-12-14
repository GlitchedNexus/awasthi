import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vite-plus/test";
import { TabsList, TabsPanel, TabsRoot, TabsTab } from "../../index";

test("tabs expose the selected panel and support arrow-key navigation", async () => {
  const user = userEvent.setup();
  render(
    <TabsRoot defaultValue="profile">
      <TabsList aria-label="Settings" activateOnFocus>
        <TabsTab value="profile">Profile</TabsTab>
        <TabsTab value="notifications">Notifications</TabsTab>
      </TabsList>
      <TabsPanel value="profile">Manage your public profile.</TabsPanel>
      <TabsPanel value="notifications">Manage email notifications.</TabsPanel>
    </TabsRoot>,
  );

  await user.tab();
  expect(screen.getByRole("tab", { name: "Profile", selected: true })).toHaveFocus();
  await user.keyboard("{ArrowRight}");

  expect(screen.getByRole("tab", { name: "Notifications", selected: true })).toHaveFocus();
  expect(screen.getByRole("tabpanel", { name: "Notifications" })).toHaveTextContent(
    "Manage email notifications.",
  );
});
