import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/button";
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from "./dialog";

const meta = {
  component: DialogContent,
  render: (args) => (
    <DialogRoot>
      <DialogTrigger render={<Button />}>Manage updates</DialogTrigger>
      <DialogContent {...args}>
        <DialogTitle>Manage updates</DialogTitle>
        <DialogDescription>Choose which product updates you want to receive.</DialogDescription>
        <DialogClose render={<Button variant="secondary" />}>Close</DialogClose>
      </DialogContent>
    </DialogRoot>
  ),
} satisfies Meta<typeof DialogContent>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
