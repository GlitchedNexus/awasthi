import type { Meta, StoryObj } from "@storybook/react-vite";
import { WorkspaceDetails } from "./workspace-details";

const meta = {
  title: "Patterns/Workspace details",
  component: WorkspaceDetails,
} satisfies Meta<typeof WorkspaceDetails>;
export default meta;
export const Overview: StoryObj<typeof meta> = {};
