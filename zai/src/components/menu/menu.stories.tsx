import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/button";
import {
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuRoot,
  MenuSeparator,
  MenuTrigger,
} from "./menu";

const meta = {
  component: MenuContent,
  render: (args) => (
    <MenuRoot>
      <MenuTrigger render={<Button variant="secondary" />}>Actions</MenuTrigger>
      <MenuContent {...args}>
        <MenuItem>Edit details</MenuItem>
        <MenuItem>Transfer to another team</MenuItem>
        <MenuSeparator />
        <MenuItem tone="danger">Decommission</MenuItem>
      </MenuContent>
    </MenuRoot>
  ),
} satisfies Meta<typeof MenuContent>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ReviewDecisions: Story = {
  render: (args) => (
    <MenuRoot>
      <MenuTrigger render={<Button />}>Record decision</MenuTrigger>
      <MenuContent {...args}>
        <MenuGroup>
          <MenuGroupLabel>Review</MenuGroupLabel>
          <MenuItem>Approve</MenuItem>
          <MenuItem>Request changes</MenuItem>
          <MenuItem tone="danger">Reject</MenuItem>
        </MenuGroup>
        <MenuSeparator />
        <MenuGroup>
          <MenuGroupLabel>Lifecycle</MenuGroupLabel>
          <MenuItem tone="danger">Suspend</MenuItem>
          <MenuItem disabled>Reinstate</MenuItem>
        </MenuGroup>
      </MenuContent>
    </MenuRoot>
  ),
};
