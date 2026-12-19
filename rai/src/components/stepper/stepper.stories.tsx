import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stepper } from "../../index";
const meta = {
  component: Stepper,
  args: { "aria-label": "Setup", steps: ["Workspace", "Preferences", "Review"], current: 1 },
} satisfies Meta<typeof Stepper>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Vertical: StoryObj<typeof meta> = { args: { orientation: "vertical", current: 2 } };
