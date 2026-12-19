import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  ArchiveIcon,
  CheckIcon,
  ClockIcon,
  PauseIcon,
  PencilLineIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react";
import { Badge, type BadgeProps } from "./badge";

const meta = { component: Badge, args: { children: "Queued" } } satisfies Meta<typeof Badge>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const InProgress: Story = { args: { tone: "info", children: "Deploying" } };
export const Success: Story = { args: { tone: "success", children: "Deployed" } };
export const Warning: Story = { args: { tone: "warning", children: "Changes requested" } };
export const Failure: Story = { args: { tone: "danger", children: "Build failed" } };

export const WithIcon: Story = { args: { tone: "success", icon: CheckIcon, children: "Approved" } };

// Apps keep their own mapping from domain states to badges. This one is only an example.
const workflow: Record<string, Pick<BadgeProps, "tone" | "icon"> & { label: string }> = {
  draft: { label: "Draft", tone: "neutral", icon: PencilLineIcon },
  submitted: { label: "Submitted", tone: "info", icon: ClockIcon },
  changes_requested: { label: "Changes requested", tone: "warning", icon: TriangleAlertIcon },
  approved: { label: "Approved", tone: "success", icon: CheckIcon },
  rejected: { label: "Rejected", tone: "danger", icon: XIcon },
  suspended: { label: "Suspended", tone: "warning", icon: PauseIcon },
  archived: { label: "Archived", tone: "neutral", icon: ArchiveIcon },
};

export const StatusMapping: Story = {
  render: () => (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
      {Object.entries(workflow).map(([key, { label, ...badge }]) => (
        <Badge key={key} {...badge}>
          {label}
        </Badge>
      ))}
    </div>
  ),
};
