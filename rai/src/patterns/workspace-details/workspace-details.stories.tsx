import type { Meta, StoryObj } from "@storybook/react-vite";
import { WorkspaceDetails } from "./workspace-details";
import { exampleSource } from "../../stories/example-source";
import { default as source } from "./workspace-details.tsx?raw";

const meta = {
  title: "Patterns/Workspace details",
  component: WorkspaceDetails,
  parameters: exampleSource({ source, render: "<WorkspaceDetails />" }),
} satisfies Meta<typeof WorkspaceDetails>;
export default meta;
export const Overview: StoryObj<typeof meta> = {};
