import type { Meta, StoryObj } from "@storybook/react-vite";
import { Container, Card } from "../../index";
const meta = {
  id: "components-container",
  title: "Layout/Container",
  component: Container,
  args: { children: <Card>Workspace settings</Card> },
} satisfies Meta<typeof Container>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Fluid: StoryObj<typeof meta> = { args: { fluid: true } };
