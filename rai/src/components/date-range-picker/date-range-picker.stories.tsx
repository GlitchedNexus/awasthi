import { arSA } from "react-day-picker/locale";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DateRangePicker } from "../../index";
const meta = {
  component: DateRangePicker,
  args: { label: "Reporting period", defaultMonth: new Date(2026, 9, 1) },
} satisfies Meta<typeof DateRangePicker>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Selected: StoryObj<typeof meta> = {
  args: { defaultValue: { from: new Date(2026, 9, 7), to: new Date(2026, 9, 12) } },
};
export const Disabled: StoryObj<typeof meta> = { args: { disabled: true } };

export const RightToLeft: StoryObj<typeof meta> = {
  args: {
    locale: arSA,
    dir: "rtl",
    label: "الفترة",
    labels: { apply: "تطبيق", cancel: "إلغاء", clear: "مسح", placeholder: "اختر التواريخ" },
  },
};
export const BlockedDates: StoryObj<typeof meta> = {
  args: { disabledDays: { dayOfWeek: [0, 6] }, label: "Weekday bookings" },
};
