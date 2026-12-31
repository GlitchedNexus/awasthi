import type { Meta, StoryObj } from "@storybook/react-vite";
import { PasswordInput, FieldRoot, FieldLabel } from "../../index";
const meta = {
  component: PasswordInput,
  render: (args) => (
    <FieldRoot className="rai-story-preview">
      <FieldLabel>Password</FieldLabel>
      <PasswordInput {...args} />
    </FieldRoot>
  ),
} satisfies Meta<typeof PasswordInput>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Disabled: StoryObj<typeof meta> = { args: { disabled: true } };
export const NewPassword: StoryObj<typeof meta> = {
  args: { autoComplete: "new-password", required: true, minLength: 12 },
};
