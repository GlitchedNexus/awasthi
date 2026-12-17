import type { Meta, StoryObj } from "@storybook/react-vite";
import { Meter } from "./meter";

const meta = {
  id: "components-meter",
  title: "Data Visualization/Meter",
  component: Meter,
  render: (args) => (
    <div className="zai-story-preview">
      <Meter {...args} />
    </div>
  ),
  args: { label: "Storage used", value: 42, warningAt: 80, criticalAt: 95, locale: "en" },
} satisfies Meta<typeof Meter>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Warning: Story = { args: { value: 86 } };
export const Critical: Story = { args: { value: 97 } };

export const CustomRange: Story = {
  args: {
    label: "Seats assigned",
    value: 46,
    max: 50,
    warningAt: 45,
    criticalAt: 50,
    format: { style: "decimal" },
    statusLabels: { warning: "Almost full" },
  },
};

export const Quotas: Story = {
  render: () => (
    <div className="zai-story-preview">
      <Meter label="Storage used" value={42} warningAt={80} criticalAt={95} locale="en" />
      <Meter label="Build minutes" value={86} warningAt={80} criticalAt={95} locale="en" />
      <Meter label="API requests" value={97} warningAt={80} criticalAt={95} locale="en" />
    </div>
  ),
};
