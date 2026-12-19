import type { Meta, StoryObj } from "@storybook/react-vite";
import { TabsList, TabsPanel, TabsRoot, TabsTab } from "./tabs";

const meta = {
  component: TabsList,
  render: (args) => (
    <TabsRoot defaultValue="profile">
      <TabsList {...args} aria-label="Settings">
        <TabsTab value="profile">Profile</TabsTab>
        <TabsTab value="notifications">Notifications</TabsTab>
      </TabsList>
      <TabsPanel value="profile">Manage your public profile.</TabsPanel>
      <TabsPanel value="notifications">Manage email notifications.</TabsPanel>
    </TabsRoot>
  ),
} satisfies Meta<typeof TabsList>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
