import type { Meta, StoryObj } from "@storybook/react-vite";
import { Separator, Stack } from "../../index";
const meta = {
  id: "components-separator",
  title: "Layout/Separator",
  component: Separator,
  render: (args) => (
    <Stack direction={args.orientation === "vertical" ? "row" : "column"}>
      <span>Overview</span>
      <Separator {...args} />
      <span>Activity</span>
    </Stack>
  ),
} satisfies Meta<typeof Separator>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Vertical: StoryObj<typeof meta> = { args: { orientation: "vertical" } };
