import type { Meta, StoryObj } from "@storybook/react-vite";
import { Engineering } from "./analytics";
import { exampleSource } from "../../stories/example-source";
import { default as source } from "./analytics.tsx?raw";
import { default as data } from "../../fixtures/analytics.ts?raw";

const meta = {
  title: "Patterns/Analytics",
  component: Engineering,
  parameters: {
    layout: "padded",
    ...exampleSource({
      source,
      render: "<Engineering />",
      dependencies: { "../../fixtures/analytics": data },
    }),
  },
} satisfies Meta<typeof Engineering>;
export default meta;
export const Overview: StoryObj<typeof meta> = {};
