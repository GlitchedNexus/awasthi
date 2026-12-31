import type { Meta, StoryObj } from "@storybook/react-vite";
import { Filtering } from "./filtering";

const meta = {
  title: "Patterns/Search and filtering",
  component: Filtering,
} satisfies Meta<typeof Filtering>;
export default meta;
export const AssetLibrary: StoryObj<typeof meta> = {};
