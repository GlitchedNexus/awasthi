import type { Meta, StoryObj } from "@storybook/react-vite";
import { DescriptionList } from "../../index";
const meta = {
  component: DescriptionList,
  args: {
    items: [
      { term: "Workspace", description: "Design studio" },
      { term: "Owner", description: "Alex Morgan" },
      { term: "Region", description: "Toronto" },
    ],
  },
} satisfies Meta<typeof DescriptionList>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Stacked: StoryObj<typeof meta> = { args: { stacked: true } };
