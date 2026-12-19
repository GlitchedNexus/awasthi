import type { Meta, StoryObj } from "@storybook/react-vite";
import { DatePicker, FieldRoot, FieldLabel, FieldDescription, Stack } from "../../index";
import { useState } from "react";
const meta = {
  component: DatePicker,
  render: (args) => (
    <FieldRoot>
      <FieldLabel>Publish date</FieldLabel>
      <DatePicker {...args} />
      <FieldDescription>Use the local date for your workspace.</FieldDescription>
    </FieldRoot>
  ),
} satisfies Meta<typeof DatePicker>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Disabled: StoryObj<typeof meta> = {
  args: { defaultValue: "2026-10-01", disabled: true },
};
function DateRange() {
  const [start, setStart] = useState("2026-10-01");
  return (
    <Stack>
      <FieldRoot>
        <FieldLabel>From</FieldLabel>
        <DatePicker name="from" value={start} onChange={(e) => setStart(e.currentTarget.value)} />
      </FieldRoot>
      <FieldRoot>
        <FieldLabel>Through</FieldLabel>
        <DatePicker name="through" min={start} defaultValue="2026-10-31" />
      </FieldRoot>
    </Stack>
  );
}
export const Range: StoryObj<typeof meta> = { render: () => <DateRange /> };
