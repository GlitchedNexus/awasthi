import type { Meta, StoryObj } from "@storybook/react-vite";
import { PinInput, FieldRoot, FieldLabel } from "../../index";
const meta = {
  component: PinInput,
  render: (args) => (
    <FieldRoot className="zai-story-preview">
      <FieldLabel>Verification code</FieldLabel>
      <PinInput {...args} />
    </FieldRoot>
  ),
} satisfies Meta<typeof PinInput>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Masked: StoryObj<typeof meta> = { args: { length: 4, mask: true } };
export const Disabled: StoryObj<typeof meta> = { args: { disabled: true } };
