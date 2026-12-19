import type { Meta, StoryObj } from "@storybook/react-vite";
import { CopyButton } from "./copy-button";

const meta = {
  component: CopyButton,
  args: { text: "PRJ-042" },
  render: (args) => (
    <div className="rai-story-preview">
      <code className="rai-metadata">{args.text}</code>
      <CopyButton {...args} />
    </div>
  ),
} satisfies Meta<typeof CopyButton>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const ShareLink: Story = {
  args: { label: "Copy link", text: "https://example.com/projects/atlas", variant: "primary" },
};
export const Disabled: Story = { args: { disabled: true } };
