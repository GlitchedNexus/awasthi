import type { Meta, StoryObj } from "@storybook/react-vite";
import { ToggleGroup, ToggleGroupItem } from "../../index";
const meta = {
  component: ToggleGroup,
  args: {
    "aria-label": "Layout",
    defaultValue: ["grid"],
    children: (
      <>
        <ToggleGroupItem value="list">List</ToggleGroupItem>
        <ToggleGroupItem value="grid">Grid</ToggleGroupItem>
        <ToggleGroupItem value="tiles">Tiles</ToggleGroupItem>
      </>
    ),
  },
} satisfies Meta<typeof ToggleGroup>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Vertical: Story = { args: { orientation: "vertical" } };
export const Disabled: Story = { args: { disabled: true } };
export const Multiple: Story = {
  args: {
    multiple: true,
    "aria-label": "Asset types",
    defaultValue: ["image", "video"],
    children: (
      <>
        <ToggleGroupItem value="image">Images</ToggleGroupItem>
        <ToggleGroupItem value="video">Videos</ToggleGroupItem>
        <ToggleGroupItem value="pdf">PDFs</ToggleGroupItem>
      </>
    ),
  },
};
