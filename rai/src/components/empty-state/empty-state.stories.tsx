import type { Meta, StoryObj } from "@storybook/react-vite";
import { EmptyState } from "./empty-state";
import { Button } from "../button/button";

const meta = { component: EmptyState, args: { title: "No pending invitations" } } satisfies Meta<
  typeof EmptyState
>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const FirstProject: Story = {
  args: {
    title: "No projects yet",
    description: "Create your first project to start working with your team.",
    actions: <Button size="sm">New project</Button>,
  },
};
