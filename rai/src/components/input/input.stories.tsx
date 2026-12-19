import type { Meta, StoryObj } from "@storybook/react-vite";
import { FieldDescription, FieldError, FieldLabel, FieldRoot } from "../field/field";
import { Input } from "./input";

const meta = {
  component: Input,
  args: { placeholder: "payments-gateway" },
  render: (args) => (
    <FieldRoot style={{ maxInlineSize: "20rem" }}>
      <FieldLabel>Application code</FieldLabel>
      <Input {...args} />
      <FieldDescription>Lowercase letters, numbers, and hyphens.</FieldDescription>
    </FieldRoot>
  ),
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Filled: Story = { args: { defaultValue: "ledger" } };
export const Disabled: Story = { args: { disabled: true, defaultValue: "ledger" } };
export const Invalid: Story = {
  render: (args) => (
    <FieldRoot invalid style={{ maxInlineSize: "20rem" }}>
      <FieldLabel>Application code</FieldLabel>
      <Input {...args} defaultValue="Payments Gateway" />
      <FieldError match>Use lowercase letters, numbers, and hyphens only.</FieldError>
    </FieldRoot>
  ),
};
