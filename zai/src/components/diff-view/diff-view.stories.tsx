import type { Meta, StoryObj } from "@storybook/react-vite";
import { CheckIcon, ClockIcon } from "lucide-react";
import { Badge } from "../badge/badge";
import { DiffView } from "./diff-view";

const meta = {
  component: DiffView,
  args: {
    changes: [
      { field: "name", label: "Name", before: "Ledger", after: "Payments ledger" },
      { field: "criticality", label: "Criticality", before: "Medium", after: "High" },
      {
        field: "repository",
        label: "Repository",
        before: null,
        after: "github.com/acme/payments-ledger",
      },
      { field: "notes", label: "Notes", before: "Migrating from the old registry.", after: "" },
    ],
  },
  render: (args) => (
    <div style={{ maxInlineSize: "44rem" }}>
      <DiffView {...args} />
    </div>
  ),
} satisfies Meta<typeof DiffView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Narrow: Story = {
  render: (args) => (
    <div style={{ maxInlineSize: "20rem" }}>
      <DiffView {...args} />
    </div>
  ),
};

export const RichValues: Story = {
  args: {
    changes: [
      {
        field: "status",
        label: "Status",
        before: (
          <Badge tone="info" icon={ClockIcon}>
            Pending
          </Badge>
        ),
        after: (
          <Badge tone="success" icon={CheckIcon}>
            Published
          </Badge>
        ),
      },
      {
        field: "description",
        label: "Description",
        before: "Stores payment events.",
        after: "Stores payment events.\nPublishes settlement summaries every night.",
      },
    ],
  },
};

export const Empty: Story = { args: { changes: [] } };
