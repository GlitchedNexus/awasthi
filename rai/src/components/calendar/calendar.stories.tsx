import type { Meta, StoryObj } from "@storybook/react-vite";
import { Calendar } from "../../index";
const meta = {
  component: Calendar,
  args: { mode: "single", defaultMonth: new Date(2026, 9, 1), "aria-label": "Schedule" },
} satisfies Meta<typeof Calendar>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Weekdays: StoryObj<typeof meta> = { args: { disabled: { dayOfWeek: [0, 6] } } };
export const LeapMonth: StoryObj<typeof meta> = {
  args: { defaultMonth: new Date(2028, 1, 1), "aria-label": "Delivery day" },
};
export const Multiple: StoryObj<typeof meta> = {
  args: { mode: "multiple", "aria-label": "Office days", disabled: { dayOfWeek: [0, 6] } },
};
