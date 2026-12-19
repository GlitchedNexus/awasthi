import type { Meta, StoryObj } from "@storybook/react-vite";
import { Calendar } from "../../index";
const meta = {
  component: Calendar,
  args: { mode: "single", defaultMonth: new Date(2026, 9, 1), "aria-label": "Schedule" },
} satisfies Meta<typeof Calendar>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Weekdays: StoryObj<typeof meta> = { args: { disabled: { dayOfWeek: [0, 6] } } };
