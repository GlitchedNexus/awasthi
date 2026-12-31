import type { Meta, StoryObj } from "@storybook/react-vite";
import { ChannelSetup } from "./channel-setup";

const meta = {
  title: "Patterns/Channel setup",
  component: ChannelSetup,
} satisfies Meta<typeof ChannelSetup>;
export default meta;
export const Overview: StoryObj<typeof meta> = {};
