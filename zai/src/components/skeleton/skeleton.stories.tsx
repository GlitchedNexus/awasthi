import type { Meta, StoryObj } from "@storybook/react-vite";
import { Skeleton } from "./skeleton";

const meta = { component: Skeleton, args: { width: "16rem" } } satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Paragraph: Story = { args: { lines: 3, width: "24rem" } };
export const Block: Story = { args: { variant: "block", width: "100%", height: "8rem" } };
export const Circle: Story = { args: { variant: "circle", width: undefined } };

export const DetailPage: Story = {
  render: () => (
    <section
      aria-busy="true"
      aria-label="Loading application"
      style={{ display: "grid", gap: "1.5rem", maxInlineSize: "40rem" }}
    >
      <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
        <Skeleton variant="circle" />
        <Skeleton width="12rem" />
      </div>
      <Skeleton lines={3} />
      <Skeleton variant="block" height="10rem" />
    </section>
  ),
};
