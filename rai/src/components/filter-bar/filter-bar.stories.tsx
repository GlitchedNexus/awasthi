import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import {
  FilterBar,
  Stack,
  SelectRoot,
  SelectTrigger,
  SelectContent,
  SelectItem,
} from "../../index";

function StatusFilter({
  options,
  status,
  onChange,
}: {
  options: string[];
  status: string;
  onChange: (value: string) => void;
}) {
  const items = [
    { label: "All statuses", value: "" },
    ...options.map((value) => ({ label: value, value })),
  ];
  return (
    <SelectRoot items={items} value={status} onValueChange={(value) => onChange(value ?? "")}>
      <SelectTrigger aria-label="Status" style={{ width: "10rem", maxWidth: "100%" }} />
      <SelectContent>
        {items.map(({ label, value }) => (
          <SelectItem key={value} value={value}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </SelectRoot>
  );
}

function Example({ simple = false }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const matches = ["Atlas", "Signal", "Archive"].filter(
    (name) =>
      (!status || status === (name === "Archive" ? "Archived" : "Active")) &&
      name.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <Stack>
      <FilterBar
        label="Search projects"
        query={query}
        onQueryChange={setQuery}
        onReset={!simple && (query || status) ? () => setStatus("") : undefined}
      >
        {!simple && (
          <StatusFilter options={["Active", "Archived"]} status={status} onChange={setStatus} />
        )}
      </FilterBar>
      <output>{matches.join(", ") || "No matching projects"}</output>
    </Stack>
  );
}

const applications = [
  { name: "Atlas", status: "Live" },
  { name: "Signal", status: "Draft" },
  { name: "Beacon", status: "Live" },
];

function Registry() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const matches = applications.filter(
    (app) =>
      (!status || app.status === status) && app.name.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <Stack>
      <FilterBar
        label="Search applications"
        query={query}
        onQueryChange={setQuery}
        resetLabel="Clear filters"
        onReset={query || status ? () => setStatus("") : undefined}
      >
        <StatusFilter options={["Live", "Draft"]} status={status} onChange={setStatus} />
      </FilterBar>
      <output>{matches.map((app) => app.name).join(", ") || "No matching applications"}</output>
    </Stack>
  );
}

const meta = { component: FilterBar } satisfies Meta<typeof FilterBar>;
export default meta;
export const Default: StoryObj = { render: () => <Example /> };
export const SearchOnly: StoryObj = { render: () => <Example simple /> };
export const ApplicationRegistry: StoryObj = { render: () => <Registry /> };
