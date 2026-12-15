import type { Meta, StoryObj } from "@storybook/react-vite";
import { PageHeader } from "./page-header";
import { Button } from "../button/button";

const meta = { component: PageHeader, args: { title: "Projects" } } satisfies Meta<
  typeof PageHeader
>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Workspace: Story = {
  args: {
    breadcrumbs: (
      <>
        <a href="#workspace">Workspace</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Projects</span>
      </>
    ),
    description: "Manage the projects shared with your team.",
    actions: (
      <>
        <Button variant="secondary" size="sm">
          Import
        </Button>
        <Button size="sm">New project</Button>
      </>
    ),
  },
};
