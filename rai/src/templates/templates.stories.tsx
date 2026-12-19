import type { Meta, StoryObj } from "@storybook/react-vite";
import { ProjectDashboard } from "./project-dashboard";
import { WorkspaceSetup } from "./workspace-setup";

const meta = {
  title: "Templates/Studio",
  parameters: { layout: "fullscreen" },
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;
export const Dashboard: StoryObj = { render: () => <ProjectDashboard /> };
export const Setup: StoryObj = { render: () => <WorkspaceSetup /> };
