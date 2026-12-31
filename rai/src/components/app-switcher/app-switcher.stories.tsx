import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { AppSwitcher, type AppSwitcherProps } from "./app-switcher";
function Example(props: AppSwitcherProps) {
  const [value, setValue] = useState(props.value);
  return <AppSwitcher {...props} value={value} onValueChange={setValue} />;
}
const meta = {
  component: AppSwitcher,
  render: (props) => <Example {...props} />,
  args: {
    apps: [
      { id: "studio", label: "Studio" },
      { id: "library", label: "Library" },
      { id: "billing", label: "Billing", disabled: true },
    ],
    value: "studio",
    onValueChange: () => {},
  },
} satisfies Meta<typeof AppSwitcher>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Empty: StoryObj<typeof meta> = { args: { apps: [], value: "" } };
export const LongLabel: StoryObj<typeof meta> = {
  args: { apps: [{ id: "studio", label: "InternationalDesignAndEngineeringWorkspace" }] },
};
