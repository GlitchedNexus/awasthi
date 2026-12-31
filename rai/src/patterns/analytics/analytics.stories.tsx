import type { Meta, StoryObj } from "@storybook/react-vite";
import { Engineering } from "./analytics";

const meta = {
  title: "Patterns/Analytics",
  component: Engineering,
  parameters: { layout: "padded" },
} satisfies Meta<typeof Engineering>;
export default meta;
export const Overview: StoryObj<typeof meta> = {};
