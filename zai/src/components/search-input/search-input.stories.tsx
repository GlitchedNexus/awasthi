import type { Meta, StoryObj } from "@storybook/react-vite";
import { SearchInput, FieldRoot, FieldLabel } from "../../index";
const meta = {
  component: SearchInput,
  args: { placeholder: "Title or asset ID" },
  render: (args) => (
    <FieldRoot className="zai-story-preview">
      <FieldLabel>Search assets</FieldLabel>
      <SearchInput {...args} />
    </FieldRoot>
  ),
} satisfies Meta<typeof SearchInput>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const WithQuery: StoryObj<typeof meta> = { args: { defaultValue: "Typography" } };
export const Disabled: StoryObj<typeof meta> = { args: { disabled: true } };
