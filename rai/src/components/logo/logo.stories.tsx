import type { Meta, StoryObj } from "@storybook/react-vite";
import { Logo } from "./logo";
const meta = { component: Logo, args: { label: "Rai" } } satisfies Meta<typeof Logo>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Accent: StoryObj<typeof meta> = {
  args: { size: 96, style: { color: "var(--rai-color-ultramarine)" } },
};
