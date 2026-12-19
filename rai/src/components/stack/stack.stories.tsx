import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stack, Button } from "../../index";
const meta = {
  id: "components-stack",
  title: "Layout/Stack",
  component: Stack,
  args: {
    align: "start",
    children: (
      <>
        <Button>Publish</Button>
        <Button variant="secondary">Save draft</Button>
      </>
    ),
  },
} satisfies Meta<typeof Stack>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Toolbar: StoryObj<typeof meta> = { args: { direction: "row", gap: 2, wrap: true } };
