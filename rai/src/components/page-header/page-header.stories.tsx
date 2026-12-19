import type { Meta, StoryObj } from "@storybook/react-vite";
import { PageHeader } from "./page-header";
import { Button } from "../button/button";
import { BreadcrumbItem, Breadcrumbs } from "../breadcrumbs/breadcrumbs";

const meta = {
  id: "components-page-header",
  title: "Layout/Page Header",
  component: PageHeader,
  args: { title: "Projects" },
} satisfies Meta<typeof PageHeader>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Workspace: Story = {
  args: {
    breadcrumbs: (
      <Breadcrumbs>
        <BreadcrumbItem href="#workspace">Workspace</BreadcrumbItem>
        <BreadcrumbItem current>Projects</BreadcrumbItem>
      </Breadcrumbs>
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
