import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/button";
import { Alert } from "./alert";

const meta = {
  component: Alert,
  args: {
    title: "Awaiting review",
    children: "A member of the platform team will review this application.",
  },
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Neutral: Story = {
  args: { tone: "neutral", title: "Draft", children: "Only your team can see this application." },
};
export const Success: Story = {
  args: { tone: "success", title: "Approved", children: "Approved by Priya Raman on 12 Dec." },
};
export const ChangesRequested: Story = {
  args: {
    tone: "warning",
    title: "Changes requested",
    children: "Update the data retention policy before resubmitting.",
    action: (
      <Button size="sm" variant="secondary">
        Edit application
      </Button>
    ),
  },
};
export const Danger: Story = {
  args: {
    tone: "danger",
    title: "The application could not be submitted",
    children: "Check your connection and try again.",
    action: <Button size="sm">Try again</Button>,
  },
};
export const TitleOnly: Story = {
  args: { tone: "warning", title: "This application is suspended.", children: undefined },
};
