import type { Meta, StoryObj } from "@storybook/react-vite";
import { Avatar } from "../../index";
const meta = { component: Avatar, args: { name: "Alex Morgan" } } satisfies Meta<typeof Avatar>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Small: StoryObj<typeof meta> = { args: { size: "sm", name: "Kai" } };
export const CustomInitials: StoryObj<typeof meta> = {
  args: { size: "lg", name: "Design studio", initials: "DS" },
};

export const Image: StoryObj<typeof meta> = {
  args: { name: "Rai studio", src: "./identity/app-icon.svg", size: "lg" },
};
export const UnavailableImage: StoryObj<typeof meta> = {
  args: { name: "Éva Park", src: "data:image/png;base64,AA==" },
};
