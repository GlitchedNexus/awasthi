import type { Meta, StoryObj } from "@storybook/react-vite";
import { Kbd } from "../../index";
const meta = { component: Kbd, args: { children: "Enter" } } satisfies Meta<typeof Kbd>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Shortcut: StoryObj<typeof meta> = {
  render: () => (
    <span>
      Search <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd>
    </span>
  ),
};
