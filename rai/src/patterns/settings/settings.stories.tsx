import type { Meta, StoryObj } from "@storybook/react-vite";
import { Settings } from "./settings";

const meta = {
  title: "Patterns/Settings",
  component: Settings,
} satisfies Meta<typeof Settings>;
export default meta;
export const Typography: StoryObj<typeof meta> = {};
