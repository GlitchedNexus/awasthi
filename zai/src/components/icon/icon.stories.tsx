import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  ArchiveIcon,
  CheckIcon,
  ChevronRightIcon,
  CircleAlertIcon,
  ClockIcon,
  CopyIcon,
  InfoIcon,
  PencilLineIcon,
  SearchIcon,
  TrashIcon,
  TriangleAlertIcon,
  UsersIcon,
} from "lucide-react";
import { Button } from "../button/button";
import { Icon } from "./icon";

const meta = { component: Icon, args: { icon: InfoIcon } } satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

const gallery = {
  Info: InfoIcon,
  Check: CheckIcon,
  Warning: TriangleAlertIcon,
  Error: CircleAlertIcon,
  Pending: ClockIcon,
  Draft: PencilLineIcon,
  Archive: ArchiveIcon,
  Search: SearchIcon,
  Copy: CopyIcon,
  Team: UsersIcon,
  Delete: TrashIcon,
  Next: ChevronRightIcon,
};

export const Gallery: Story = {
  render: () => (
    <ul
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(6rem, 1fr))",
        gap: "1rem",
        listStyle: "none",
        padding: 0,
      }}
    >
      {Object.entries(gallery).map(([name, glyph]) => (
        <li key={name} style={{ display: "grid", justifyItems: "center", gap: "0.5rem" }}>
          <Icon icon={glyph} style={{ fontSize: "1.5rem" }} />
          <span className="zai-metadata">{name}</span>
        </li>
      ))}
    </ul>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div style={{ display: "flex", alignItems: "end", gap: "1rem" }}>
      {["0.875rem", "1rem", "1.5rem", "2rem", "3rem"].map((size) => (
        <Icon key={size} icon={ClockIcon} style={{ fontSize: size }} />
      ))}
    </div>
  ),
};

export const InButtons: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "0.5rem" }}>
      <Button>
        <Icon icon={CheckIcon} />
        Approve
      </Button>
      <Button variant="secondary">
        <Icon icon={SearchIcon} />
        Search
      </Button>
      <Button variant="danger">
        <Icon icon={TrashIcon} />
        Delete draft
      </Button>
    </div>
  ),
};
