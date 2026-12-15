import type { Meta, StoryObj } from "@storybook/react-vite";
import { Badge } from "./badge";

const meta = { component: Badge, args: { children: "Queued" } } satisfies Meta<typeof Badge>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const InProgress: Story = { args: { tone: "info", children: "Deploying" } };
export const Success: Story = { args: { tone: "success", children: "Deployed" } };
export const Warning: Story = { args: { tone: "warning", children: "Changes requested" } };
export const Failure: Story = { args: { tone: "danger", children: "Build failed" } };
