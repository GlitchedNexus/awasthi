import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  CheckIcon,
  FilePlusIcon,
  PauseIcon,
  PencilLineIcon,
  SendIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { DiffView } from "../diff-view/diff-view";
import { Timeline, TimelineItem } from "./timeline";

const meta = {
  id: "components-timeline",
  title: "Data Visualization/Timeline",
  component: Timeline,
  args: { "aria-label": "Review history", locale: "en-GB", timeZone: "UTC" },
  render: (args) => (
    <Timeline {...args}>
      <TimelineItem
        title="Created"
        actor="Sam Ortiz"
        time="2026-11-28T10:12:00Z"
        icon={FilePlusIcon}
      />
      <TimelineItem
        title="Submitted for review"
        actor="Sam Ortiz"
        time="2026-12-01T09:30:00Z"
        icon={SendIcon}
        tone="info"
      />
      <TimelineItem
        title="Changes requested"
        actor="Priya Raman"
        time="2026-12-02T16:45:00Z"
        icon={TriangleAlertIcon}
        tone="warning"
      >
        <p>Add a data retention policy and name a technical contact before resubmitting.</p>
      </TimelineItem>
      <TimelineItem
        title="Approved"
        actor="Priya Raman"
        time="2026-12-04T11:05:00Z"
        icon={CheckIcon}
        tone="success"
      />
    </Timeline>
  ),
} satisfies Meta<typeof Timeline>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithChanges: Story = {
  render: (args) => (
    <div style={{ maxInlineSize: "44rem" }}>
      <Timeline {...args} aria-label="Change history">
        <TimelineItem
          title="Details edited"
          actor="Sam Ortiz"
          time="2026-12-03T08:20:00Z"
          icon={PencilLineIcon}
        >
          <DiffView
            changes={[
              { field: "criticality", label: "Criticality", before: "Medium", after: "High" },
              {
                field: "retention",
                label: "Data retention",
                before: null,
                after: "Delete transaction logs after 7 years.",
              },
              {
                field: "contact",
                label: "Technical contact",
                before: "jo.lee",
                after: "priya.raman",
              },
            ]}
          />
        </TimelineItem>
        <TimelineItem
          title="Suspended"
          actor="Morgan Blake"
          time="2026-12-12T19:02:00Z"
          icon={PauseIcon}
          tone="warning"
        >
          <p>Paused while the incident on 12 Dec is investigated.</p>
        </TimelineItem>
      </Timeline>
    </div>
  ),
};

export const RelativeTimes: Story = {
  args: {
    formatTime: (date) => {
      const days = Math.round((date.getTime() - Date.parse("2026-12-05T12:00:00Z")) / 86_400_000);
      return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(days, "day");
    },
  },
};

export const WithoutIcons: Story = {
  render: (args) => (
    <Timeline {...args} aria-label="Activity">
      <TimelineItem
        title="Owner changed to Payments"
        actor="Sam Ortiz"
        time="2026-12-01T09:30:00Z"
      />
      <TimelineItem title="Repository linked" actor="Sam Ortiz" time="2026-12-01T09:42:00Z" />
    </Timeline>
  ),
};
