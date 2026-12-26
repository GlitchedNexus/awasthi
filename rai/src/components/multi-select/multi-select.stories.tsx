import type { Meta, StoryObj } from "@storybook/react-vite";
import { MultiSelect, FieldRoot, FieldLabel } from "../../index";
const meta = {
  component: MultiSelect,
  args: {
    options: [
      { value: "web", label: "Web" },
      { value: "mobile", label: "Mobile" },
      { value: "print", label: "Print", disabled: true },
    ],
  },
  render: (args) => (
    <FieldRoot className="rai-story-preview">
      <FieldLabel>Channels</FieldLabel>
      <MultiSelect {...args} />
    </FieldRoot>
  ),
} satisfies Meta<typeof MultiSelect>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Selected: StoryObj<typeof meta> = { args: { defaultValue: ["web", "mobile"] } };
export const Disabled: StoryObj<typeof meta> = { args: { disabled: true } };
export const LongLabels: StoryObj<typeof meta> = {
  args: {
    options: [{ value: "archive", label: "workspace-publications-international-archive-2026" }],
    defaultValue: ["archive"],
  },
};
