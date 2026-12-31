import type { Meta, StoryObj } from "@storybook/react-vite";
import { Workspace } from "./workspace";
import { exampleSource } from "../../stories/example-source";
import { default as source } from "./workspace.tsx?raw";

const meta = {
  title: "Patterns/Workspace",
  component: Workspace,
  parameters: exampleSource({ source, render: "<Workspace />" }),
} satisfies Meta<typeof Workspace>;
export default meta;
export const Library: StoryObj<typeof meta> = {};
