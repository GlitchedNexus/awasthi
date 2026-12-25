import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Badge,
  Button,
  Container,
  Card,
  Grid,
  PageHeader,
  Stack,
  SearchInput,
  ToggleGroup,
  ToggleGroupItem,
  FieldRoot,
  FieldLabel,
  EmptyState,
} from "../../index";

const files = [
  { name: "Primary wordmark", type: "SVG", id: "ID-001" },
  { name: "Monochrome wordmark", type: "SVG", id: "ID-002" },
  { name: "Identity guide", type: "PDF", id: "ID-003" },
  { name: "Type specimens", type: "PDF", id: "TY-001" },
  { name: "Launch banner", type: "PNG", id: "MK-001" },
  { name: "App icon", type: "PNG", id: "ID-004" },
];

function Filtering() {
  const [search, setSearch] = useState("");
  const [types, setTypes] = useState<string[]>([]);
  const results = files.filter(
    (file) =>
      (!types.length || types.includes(file.type)) &&
      `${file.name} ${file.id}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <main>
      <Container>
        <Stack gap={6}>
          <PageHeader
            title="Asset library"
            description="Search by title or ID and select any combination of file types."
            actions={
              <Button
                variant="secondary"
                disabled={!search && !types.length}
                onClick={() => {
                  setTypes([]);
                  setSearch("");
                }}
              >
                Clear filters
              </Button>
            }
          />
          <Grid>
            <FieldRoot>
              <FieldLabel>Search assets</FieldLabel>
              <SearchInput
                placeholder="Title or asset ID"
                value={search}
                onChange={(e) => setSearch(e.currentTarget.value)}
              />
            </FieldRoot>
            <Stack align="start" gap={2}>
              <span className="rai-field-label">File types</span>
              <ToggleGroup multiple aria-label="File types" value={types} onValueChange={setTypes}>
                {["SVG", "PDF", "PNG"].map((type) => (
                  <ToggleGroupItem key={type} value={type}>
                    {type}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </Stack>
          </Grid>
          <output className="rai-metadata">
            {results.length} of {files.length} assets
          </output>
          {results.length ? (
            <Grid>
              {results.map((file) => (
                <Card key={file.id}>
                  <Stack align="start">
                    <Badge>{file.type}</Badge>
                    <strong>{file.name}</strong>
                    <span className="rai-metadata">{file.id}</span>
                  </Stack>
                </Card>
              ))}
            </Grid>
          ) : (
            <EmptyState
              title="No matching assets"
              description="Try another title or remove a file type filter."
            />
          )}
        </Stack>
      </Container>
    </main>
  );
}
const meta = {
  title: "Patterns/Search and filtering",
  component: Filtering,
  tags: ["!autodocs"],
} satisfies Meta<typeof Filtering>;
export default meta;
export const AssetLibrary: StoryObj<typeof meta> = {};
