import type { Meta, StoryObj } from "@storybook/react-vite";
import { FieldLabel, FieldRoot } from "../field/field";
import { SelectContent, SelectItem, SelectRoot, SelectTrigger } from "./select";

const options = [
  { label: "Every day", value: "daily" },
  { label: "Every week", value: "weekly" },
  { label: "Every month", value: "monthly" },
];

const meta = {
  component: SelectTrigger,
  args: { placeholder: "Choose a frequency" },
  render: (args) => (
    <div className="rai-story-preview">
      <FieldRoot>
        <FieldLabel>Notification frequency</FieldLabel>
        <SelectRoot items={options}>
          <SelectTrigger {...args} />
          <SelectContent>
            {options.map(({ label, value }) => (
              <SelectItem key={value} value={value} disabled={value === "monthly"}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </SelectRoot>
      </FieldRoot>
    </div>
  ),
} satisfies Meta<typeof SelectTrigger>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
