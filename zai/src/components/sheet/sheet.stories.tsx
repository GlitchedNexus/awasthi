import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  SheetRoot,
  SheetTrigger,
  SheetContent,
  SheetTitle,
  SheetDescription,
  SheetClose,
  Button,
} from "../../index";
const meta = {
  component: SheetContent,
  render: (args) => (
    <SheetRoot>
      <SheetTrigger render={<Button />}>Project details</SheetTrigger>
      <SheetContent {...args}>
        <SheetTitle>Atlas</SheetTitle>
        <SheetDescription>Identity refresh for the product workspace.</SheetDescription>
        <span className="zai-metadata">PRJ-042 / IN REVIEW</span>
        <SheetClose render={<Button variant="secondary" />}>Close</SheetClose>
      </SheetContent>
    </SheetRoot>
  ),
} satisfies Meta<typeof SheetContent>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Left: StoryObj<typeof meta> = { args: { side: "left" } };
