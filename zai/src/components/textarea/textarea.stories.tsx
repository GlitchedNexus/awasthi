import type { Meta, StoryObj } from "@storybook/react-vite";
import { FieldDescription, FieldError, FieldLabel, FieldRoot } from "../field/field";
import { Textarea } from "./textarea";

const meta = {
  component: Textarea,
  render: (args) => (
    <div className="zai-story-preview">
      <FieldRoot>
        <FieldLabel>Project summary</FieldLabel>
        <Textarea {...args} />
        <FieldDescription>Visible to everyone on the project.</FieldDescription>
      </FieldRoot>
    </div>
  ),
} satisfies Meta<typeof Textarea>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { placeholder: "Describe the project…" } };
export const Disabled: Story = {
  args: { disabled: true, defaultValue: "This project is archived." },
};
export const Invalid: Story = {
  render: (args) => (
    <div className="zai-story-preview">
      <FieldRoot invalid>
        <FieldLabel>Project summary</FieldLabel>
        <Textarea {...args} required />
        <FieldError match>Enter a summary before sharing.</FieldError>
      </FieldRoot>
    </div>
  ),
};
