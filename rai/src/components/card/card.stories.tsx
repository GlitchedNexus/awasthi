import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card, Stack, Badge } from "../../index";
const meta = {
  id: "components-card",
  title: "Layout/Card",
  component: Card,
  args: {
    children: (
      <Stack align="start">
        <Badge>Draft</Badge>
        <strong>Identity guidelines</strong>
        <span className="rai-description">Updated yesterday by Alex Morgan</span>
      </Stack>
    ),
  },
} satisfies Meta<typeof Card>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Filled: StoryObj<typeof meta> = { args: { variant: "filled" } };
export const Raised: StoryObj<typeof meta> = { args: { variant: "raised" } };
