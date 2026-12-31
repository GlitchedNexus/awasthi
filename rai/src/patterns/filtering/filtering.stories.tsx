import type { Meta, StoryObj } from "@storybook/react-vite";
import { Filtering } from "./filtering";
import { exampleSource } from "../../stories/example-source";
import { default as source } from "./filtering.tsx?raw";

const meta = {
  title: "Patterns/Search and filtering",
  component: Filtering,
  parameters: exampleSource({ source, render: "<Filtering />" }),
} satisfies Meta<typeof Filtering>;
export default meta;
export const AssetLibrary: StoryObj<typeof meta> = {};
