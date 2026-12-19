import type { Meta, StoryObj } from "@storybook/react-vite";
import { NumberInput, FieldRoot, FieldLabel, FieldDescription, FieldError } from "../../index";
const meta = {
  component: NumberInput,
  args: { defaultValue: 3, min: 1, max: 10 },
  render: (args) => (
    <FieldRoot className="rai-story-preview">
      <FieldLabel>Copies</FieldLabel>
      <NumberInput {...args} />
      <FieldDescription>Choose between 1 and 10 copies.</FieldDescription>
    </FieldRoot>
  ),
} satisfies Meta<typeof NumberInput>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Disabled: Story = { args: { disabled: true } };
export const Decimal: Story = {
  render: () => (
    <FieldRoot className="rai-story-preview">
      <FieldLabel>Line height</FieldLabel>
      <NumberInput
        defaultValue={1.5}
        min={1}
        max={3}
        step={0.1}
        format={{ minimumFractionDigits: 1 }}
      />
    </FieldRoot>
  ),
};
export const Invalid: Story = {
  render: () => (
    <FieldRoot invalid className="rai-story-preview">
      <FieldLabel>Copies</FieldLabel>
      <NumberInput required min={1} />
      <FieldError match>Enter the number of copies.</FieldError>
    </FieldRoot>
  ),
};
