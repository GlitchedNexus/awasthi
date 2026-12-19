import type { Meta, StoryObj } from "@storybook/react-vite";
import { Banner } from "../../index";
import { useState } from "react";
const meta = {
  component: Banner,
  args: { children: "Your workspace has been updated." },
} satisfies Meta<typeof Banner>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
function Example() {
  const [open, setOpen] = useState(true);
  return open ? (
    <Banner tone="warning" onDismiss={() => setOpen(false)}>
      Maintenance starts at 21:00 UTC.
    </Banner>
  ) : (
    <span>Announcement dismissed</span>
  );
}
export const Dismissible: StoryObj<typeof meta> = { render: () => <Example /> };
