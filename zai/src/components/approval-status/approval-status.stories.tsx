import type { Meta, StoryObj } from "@storybook/react-vite";
import { ApprovalStatus, type ApprovalStatusValue } from "./approval-status";

const meta = {
  component: ApprovalStatus,
  args: { status: "submitted" },
} satisfies Meta<typeof ApprovalStatus>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

const all: ApprovalStatusValue[] = [
  "draft",
  "submitted",
  "changes_requested",
  "approved",
  "rejected",
  "suspended",
  "decommissioned",
];

export const AllStatuses: Story = {
  render: () => (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
      {all.map((status) => (
        <ApprovalStatus key={status} status={status} />
      ))}
    </div>
  ),
};
