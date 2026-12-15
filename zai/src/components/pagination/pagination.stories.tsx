import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Pagination } from "./pagination";

const meta = {
  component: Pagination,
  args: { page: 1, pageCount: 12, onPageChange: () => {} },
  render: function Render(args) {
    const [page, setPage] = useState(args.page);
    return <Pagination {...args} page={page} onPageChange={setPage} />;
  },
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Middle: Story = { args: { page: 6 } };
export const FewPages: Story = { args: { pageCount: 4 } };
export const UnknownTotal: Story = {
  args: { pageCount: undefined, hasNextPage: true },
  render: function Render(args) {
    const [page, setPage] = useState(1);
    return <Pagination {...args} page={page} hasNextPage={page < 5} onPageChange={setPage} />;
  },
};
