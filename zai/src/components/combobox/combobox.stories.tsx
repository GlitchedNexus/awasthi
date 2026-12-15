import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { FieldDescription, FieldLabel, FieldRoot } from "../field/field";
import { ComboboxContent, ComboboxInput, ComboboxItem, ComboboxRoot } from "./combobox";

type Team = { value: string; label: string };
const teams: Team[] = [
  { value: "platform", label: "Platform infrastructure" },
  { value: "payments", label: "Payments" },
  { value: "identity", label: "Identity and access" },
  { value: "data", label: "Data engineering" },
  { value: "mobile", label: "Mobile apps" },
  { value: "support", label: "Customer support tools" },
];

const meta = {
  component: ComboboxInput,
  args: { placeholder: "Search teams" },
  render: (args) => (
    <FieldRoot style={{ maxInlineSize: "20rem" }}>
      <FieldLabel>Owner team</FieldLabel>
      <ComboboxRoot items={teams}>
        <ComboboxInput {...args} />
        <ComboboxContent empty="No teams found">
          {(team: Team) => (
            <ComboboxItem key={team.value} value={team}>
              {team.label}
            </ComboboxItem>
          )}
        </ComboboxContent>
      </ComboboxRoot>
      <FieldDescription>The team that approves changes to this application.</FieldDescription>
    </FieldRoot>
  ),
} satisfies Meta<typeof ComboboxInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Disabled: Story = { args: { disabled: true } };

function AsyncSearch() {
  const [query, setQuery] = useState("");
  const [response, setResponse] = useState<{ query: string; teams: Team[] }>();
  const needle = query.trim().toLowerCase();
  const loading = needle !== "" && response?.query !== needle;
  const results = needle !== "" && response?.query === needle ? response.teams : [];
  useEffect(() => {
    if (!needle) return;
    // Stands in for a request to the registry API.
    const timer = setTimeout(() => {
      setResponse({
        query: needle,
        teams: teams.filter((team) => team.label.toLowerCase().includes(needle)),
      });
    }, 500);
    return () => clearTimeout(timer);
  }, [needle]);
  return (
    <FieldRoot style={{ maxInlineSize: "20rem" }}>
      <FieldLabel>Reviewer team</FieldLabel>
      <ComboboxRoot items={results} filter={null} onInputValueChange={setQuery}>
        <ComboboxInput placeholder="Start typing a team name" />
        <ComboboxContent
          status={loading ? "Searching teams…" : undefined}
          empty={query.trim() ? `No teams match “${query.trim()}”.` : "Start typing to search."}
        >
          {(team: Team) => (
            <ComboboxItem key={team.value} value={team}>
              {team.label}
            </ComboboxItem>
          )}
        </ComboboxContent>
      </ComboboxRoot>
    </FieldRoot>
  );
}

export const Async: Story = { render: () => <AsyncSearch /> };
