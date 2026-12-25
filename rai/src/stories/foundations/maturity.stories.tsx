import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import {
  Badge,
  Card,
  Container,
  FieldLabel,
  FieldRoot,
  Grid,
  PageHeader,
  SearchInput,
  Stack,
} from "../../index";
import maturity from "../../maturity.json";

function Maturity() {
  const [search, setSearch] = useState("");
  const results = Object.entries(maturity)
    .flatMap(([stage, names]) =>
      names.map((name) => ({
        stage,
        name: name
          .split("-")
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(" "),
      })),
    )
    .filter((item) => item.name.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <main>
      <Container>
        <Stack gap={6}>
          <PageHeader
            title="Component maturity"
            description="Preview APIs may change in a minor release. Established APIs follow the documented deprecation process."
          />
          <FieldRoot>
            <FieldLabel>Find a component</FieldLabel>
            <SearchInput
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
            />
          </FieldRoot>
          <output className="rai-metadata">{results.length} component families</output>
          <Grid>
            {results.map(({ name, stage }) => (
              <Card key={name}>
                <Stack align="start">
                  <Badge tone={stage === "preview" ? "info" : "neutral"}>{stage}</Badge>
                  <strong>{name}</strong>
                </Stack>
              </Card>
            ))}
          </Grid>
        </Stack>
      </Container>
    </main>
  );
}
const meta = {
  title: "Foundations/Maturity",
  component: Maturity,
  tags: ["!autodocs"],
} satisfies Meta<typeof Maturity>;
export default meta;
export const Catalog: StoryObj<typeof meta> = {};
