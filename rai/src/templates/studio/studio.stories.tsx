import type { Meta, StoryObj } from "@storybook/react-vite";
import { ProjectDashboard } from "./project-dashboard";
import { WorkspaceSetup } from "./workspace-setup";
import { exampleSource } from "../../stories/example-source";
import { default as dashboard } from "./project-dashboard.tsx?raw";
import { default as setup } from "./workspace-setup.tsx?raw";
import { default as layout } from "../template.css?raw";
import { default as projects } from "./project-dashboard.css?raw";

const styles = [layout, projects];
const meta = {
  title: "Templates/Studio",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
export const Dashboard: StoryObj = {
  render: () => <ProjectDashboard />,
  parameters: exampleSource({ source: dashboard, render: "<ProjectDashboard />", styles }),
};
export const Setup: StoryObj = {
  render: () => <WorkspaceSetup />,
  parameters: exampleSource({
    source: setup,
    render: "<WorkspaceSetup />",
    dependencies: { "./project-dashboard": dashboard },
    styles,
  }),
};
