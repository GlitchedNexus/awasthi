import type { Meta, StoryObj } from "@storybook/react-vite";
import { Workspace } from "./workspace";

const meta = {
  title: "Patterns/Workspace",
  component: Workspace,
} satisfies Meta<typeof Workspace>;
export default meta;
export const Library: StoryObj<typeof meta> = {};
