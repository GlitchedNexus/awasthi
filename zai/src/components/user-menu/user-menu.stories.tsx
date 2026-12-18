import type { Meta, StoryObj } from "@storybook/react-vite";
import { UserMenu, MenuItem, MenuSeparator } from "../../index";
const meta = {
  component: UserMenu,
  args: {
    name: "Mira Chen",
    children: (
      <>
        <MenuItem>Profile</MenuItem>
        <MenuItem>Preferences</MenuItem>
        <MenuSeparator />
        <MenuItem tone="danger">Sign out</MenuItem>
      </>
    ),
  },
} satisfies Meta<typeof UserMenu>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Disabled: StoryObj<typeof meta> = { args: { disabled: true } };
