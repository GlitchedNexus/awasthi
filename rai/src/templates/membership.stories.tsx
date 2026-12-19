import type { Meta, StoryObj } from "@storybook/react-vite";
import { Authentication, Membership } from "./membership";

const meta = {
  title: "Templates/Membership",
  parameters: { layout: "fullscreen" },
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;
export const SignIn: StoryObj = { render: () => <Authentication /> };
export const AccountSettings: StoryObj = { render: () => <Membership /> };
export const TeamManagement: StoryObj = { render: () => <Membership start="team" /> };
