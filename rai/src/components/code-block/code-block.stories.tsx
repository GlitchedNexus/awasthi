import type { Meta, StoryObj } from "@storybook/react-vite";
import { CodeBlock } from "../../index";
const meta = {
  component: CodeBlock,
  args: { label: "Install dependencies", code: "vp install" },
} satisfies Meta<typeof CodeBlock>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Configuration: StoryObj<typeof meta> = {
  args: {
    label: "Workspace settings",
    language: "json",
    code: JSON.stringify({ name: "Design studio", members: 4, active: true }, null, 2),
  },
};
