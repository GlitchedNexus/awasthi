import type { Meta, StoryObj } from "@storybook/react-vite";
import { AvatarGroup } from "../../index";
const meta = {
  component: AvatarGroup,
  args: {
    "aria-label": "Contributors",
    members: [
      { id: "a", name: "Sam Park" },
      { id: "b", name: "Alex Morgan" },
      { id: "c", name: "Taylor Reed" },
    ],
  },
} satisfies Meta<typeof AvatarGroup>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Limited: StoryObj<typeof meta> = { args: { limit: 1 } };

export const CountOnly: StoryObj<typeof meta> = { args: { limit: 0 } };

export const LargeTeam: StoryObj<typeof meta> = {
  args: {
    limit: 2,
    members: Array.from({ length: 102 }, (_, i) => ({ id: String(i), name: `Member ${i + 1}` })),
  },
};
