import type { Meta, StoryObj } from "@storybook/react-vite";
import { Loader } from "./loader";

const meta = { component: Loader, parameters: { layout: "centered" } } satisfies Meta<
  typeof Loader
>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Saving: Story = { args: { label: "Saving profile" } };
