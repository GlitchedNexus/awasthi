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
export const LongLine: StoryObj<typeof meta> = {
  args: {
    label: "Build output",
    code: "Generated build report for the international workspace in reports/builds/latest.json",
    hideCopy: true,
  },
};
