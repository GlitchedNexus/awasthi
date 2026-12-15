import type { Meta, StoryObj } from "@storybook/react-vite";
import { useId } from "react";
import { Radio, RadioGroup } from "./radio-group";

const meta = {
  component: RadioGroup,
  render: function Preview(args) {
    const id = useId();
    return (
      <div className="zai-story-preview">
        <span className="zai-field-label" id={id}>
          Project visibility
        </span>
        <RadioGroup {...args} aria-labelledby={id}>
          <label htmlFor={id + "-private"}>
            <Radio id={id + "-private"} value="private" /> Private
          </label>
          <label htmlFor={id + "-team"}>
            <Radio id={id + "-team"} value="team" /> Team members
          </label>
          <label htmlFor={id + "-public"}>
            <Radio id={id + "-public"} value="public" disabled /> Anyone with the link
          </label>
        </RadioGroup>
      </div>
    );
  },
} satisfies Meta<typeof RadioGroup>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Selected: Story = { args: { defaultValue: "team" } };
export const Disabled: Story = { args: { disabled: true, defaultValue: "private" } };
