import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/button";
import { ConfirmDialog } from "./alert-dialog";

const meta = {
  component: ConfirmDialog,
  args: {
    trigger: <Button variant="danger">Suspend</Button>,
    title: "Suspend Payments gateway?",
    description: "Deployments stop until a reviewer reinstates the application.",
    confirmLabel: "Suspend application",
    onConfirm: () => new Promise((resolve) => setTimeout(resolve, 800)),
  },
} satisfies Meta<typeof ConfirmDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithReason: Story = {
  args: {
    trigger: <Button variant="danger">Reject</Button>,
    title: "Reject Payments gateway?",
    description: "The submitting team can see your reason.",
    confirmLabel: "Reject application",
    reason: {
      label: "Reason for rejection",
      description: "Explain what must change before it can be approved.",
      required: true,
    },
  },
};

export const TypedConfirmation: Story = {
  args: {
    trigger: <Button variant="danger">Decommission</Button>,
    title: "Decommission payments-gateway?",
    description: "This high criticality application will be removed from the registry.",
    confirmLabel: "Decommission",
    confirmationText: "payments-gateway",
  },
};

export const Failure: Story = {
  args: {
    onConfirm: () => Promise.reject(new Error("Service unavailable")),
    errorMessage: "The application could not be suspended. Try again.",
  },
};

export const NonDestructive: Story = {
  args: {
    trigger: <Button>Reinstate</Button>,
    tone: "primary",
    title: "Reinstate Payments gateway?",
    description: "Deployments resume immediately.",
    confirmLabel: "Reinstate application",
  },
};
