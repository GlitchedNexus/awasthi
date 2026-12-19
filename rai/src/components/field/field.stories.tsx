import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { Textarea } from "../textarea/textarea";
import { SelectRoot, SelectTrigger, SelectContent, SelectItem } from "../select/select";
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

export const KeyboardFocus: Story = {
  tags: ["!autodocs"],
  render: () => (
    <div className="rai-story-preview">
      <FieldRoot>
        <FieldLabel>Project name</FieldLabel>
        <Input defaultValue="Atlas" />
      </FieldRoot>
      <FieldRoot>
        <FieldLabel>Summary</FieldLabel>
        <Textarea />
      </FieldRoot>
      <FieldRoot>
        <FieldLabel>Visibility</FieldLabel>
        <SelectRoot defaultValue="Private">
          <SelectTrigger />
          <SelectContent>
            <SelectItem value="Private">Private</SelectItem>
            <SelectItem value="Team">Team</SelectItem>
          </SelectContent>
        </SelectRoot>
      </FieldRoot>
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    const fields = [
      canvas.getByRole("textbox", { name: "Project name" }),
      canvas.getByRole("textbox", { name: "Summary" }),
      canvas.getByRole("combobox", { name: /Visibility/ }),
    ];
    for (const field of fields) {
      await userEvent.tab();
      await expect(field).toHaveFocus();
      const style = getComputedStyle(field);
      await expect(style.outlineStyle).toBe("none");
      if (window.matchMedia("(forced-colors: active)").matches) {
        await expect(style.borderBottomWidth).toBe("3px");
      } else {
        await expect(style.boxShadow).toContain("inset");
      }
    }
  },
};
