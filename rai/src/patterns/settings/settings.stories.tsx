import type { Meta, StoryObj } from "@storybook/react-vite";
import { Settings } from "./settings";
import { exampleSource } from "../../stories/example-source";
import { default as source } from "./settings.tsx?raw";

const meta = {
  title: "Patterns/Settings",
  component: Settings,
  parameters: exampleSource({ source, render: "<Settings />" }),
} satisfies Meta<typeof Settings>;
export default meta;
export const Typography: StoryObj<typeof meta> = {};
