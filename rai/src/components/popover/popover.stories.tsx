import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/button";
import {
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverRoot,
  PopoverTitle,
  PopoverTrigger,
} from "./popover";

const meta = {
  component: PopoverContent,
  render: (args) => (
    <PopoverRoot>
      <PopoverTrigger render={<Button variant="secondary" />}>About criticality</PopoverTrigger>
      <PopoverContent {...args}>
        <PopoverTitle>Criticality</PopoverTitle>
        <PopoverDescription>
          High criticality applications need two approvals before they can be deployed.
        </PopoverDescription>
        <PopoverClose render={<Button size="sm" variant="secondary" />}>Done</PopoverClose>
      </PopoverContent>
    </PopoverRoot>
  ),
} satisfies Meta<typeof PopoverContent>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Below: Story = { args: { positionerProps: { side: "bottom", align: "start" } } };
