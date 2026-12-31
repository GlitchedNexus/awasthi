import type { Meta, StoryObj } from "@storybook/react-vite";
import { ChannelSetup } from "./channel-setup";
import { exampleSource } from "../../stories/example-source";
import { default as source } from "./channel-setup.tsx?raw";

const meta = {
  title: "Patterns/Channel setup",
  component: ChannelSetup,
  parameters: exampleSource({ source, render: "<ChannelSetup />" }),
} satisfies Meta<typeof ChannelSetup>;
export default meta;
export const Overview: StoryObj<typeof meta> = {};
