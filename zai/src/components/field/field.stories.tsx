import type { Meta, StoryObj } from "@storybook/react-vite";
import { FieldDescription, FieldError, FieldLabel, FieldRoot } from "./field";
import { Input } from "../input/input";

const meta = { component: Input } satisfies Meta<typeof Input>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Email: Story = {
  args: { type: "email", placeholder: "you@example.com" },
  render: (args) => (
    <FieldRoot>
      <FieldLabel>Email address</FieldLabel>
      <Input {...args} />
      <FieldDescription>We’ll send your receipt here.</FieldDescription>
    </FieldRoot>
  ),
};

export const Invalid: Story = {
  args: { type: "email", defaultValue: "example" },
  render: (args) => (
    <FieldRoot invalid>
      <FieldLabel>Email address</FieldLabel>
      <Input {...args} />
      <FieldError match>Enter a valid email address.</FieldError>
    </FieldRoot>
  ),
};
