import type { Meta, StoryObj } from "@storybook/react-vite";
import { BreadcrumbItem, Breadcrumbs } from "./breadcrumbs";

const meta = {
  component: Breadcrumbs,
  render: (args) => (
    <Breadcrumbs {...args}>
      <BreadcrumbItem href="#registry">Registry</BreadcrumbItem>
      <BreadcrumbItem href="#payments">Payments gateway</BreadcrumbItem>
      <BreadcrumbItem current>Approval history</BreadcrumbItem>
    </Breadcrumbs>
  ),
} satisfies Meta<typeof Breadcrumbs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Wrapping: Story = {
  render: (args) => (
    <div style={{ maxInlineSize: "16rem" }}>
      <Breadcrumbs {...args}>
        <BreadcrumbItem href="#teams">Teams</BreadcrumbItem>
        <BreadcrumbItem href="#platform">Platform infrastructure</BreadcrumbItem>
        <BreadcrumbItem href="#apps">Applications</BreadcrumbItem>
        <BreadcrumbItem current>Customer identity service</BreadcrumbItem>
      </Breadcrumbs>
    </div>
  ),
};
