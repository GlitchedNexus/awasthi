import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { FilterBar, Checkbox } from "../../index";
function Example({ simple = false }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(false);
  const matches = ["Atlas", "Signal", "Archive"].filter(
    (name) => (!active || name !== "Archive") && name.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <FilterBar
        label="Search projects"
        query={query}
        onQueryChange={setQuery}
        onReset={() => setActive(false)}
      >
        {!simple && (
          <label htmlFor="active-only">
            <Checkbox id="active-only" checked={active} onCheckedChange={setActive} /> Active only
          </label>
        )}
      </FilterBar>
      <output>{matches.join(", ") || "No matching projects"}</output>
    </>
  );
}
const meta = { component: Example } satisfies Meta<typeof Example>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const SearchOnly: StoryObj<typeof meta> = { args: { simple: true } };
