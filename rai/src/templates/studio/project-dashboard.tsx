import { useState } from "react";
import {
  BaseLayout,
  Badge,
  Button,
  Card,
  Container,
  DataTable,
  DialogRoot,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
  FieldRoot,
  FieldLabel,
  Grid,
  Input,
  PageHeader,
  SearchInput,
  Stack,
  StatTile,
  ToggleGroup,
  ToggleGroupItem,
} from "../../index";

const initialProjects = [
  { name: "Identity guidelines", owner: "Alex Morgan", done: false },
  { name: "Product illustrations", owner: "Sam Park", done: false },
  { name: "Launch photography", owner: "Taylor Reed", done: true },
  { name: "Type specimens", owner: "Alex Morgan", done: true },
  { name: "Icon library", owner: "Sam Park", done: false },
].map((item, index) => ({ ...item, id: index + 1 }));

function AddProject({ onAdd }: { onAdd: (name: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <DialogRoot open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>New project</DialogTrigger>
      <DialogContent>
        <DialogTitle>New project</DialogTitle>
        <DialogDescription>You’ll own this project in the demo workspace.</DialogDescription>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const field = new FormData(event.currentTarget).get("name");
            const name = typeof field === "string" ? field.trim() : "";
            if (name) {
              onAdd(name);
              setOpen(false);
            }
          }}
        >
          <Stack gap={4}>
            <FieldRoot>
              <FieldLabel>Project name</FieldLabel>
              <Input name="name" required maxLength={60} pattern=".*\S.*" />
            </FieldRoot>
            <Stack direction="row" wrap>
              <Button type="submit">Create project</Button>
              <DialogClose render={<Button variant="secondary" />}>Cancel</DialogClose>
            </Stack>
          </Stack>
        </form>
      </DialogContent>
    </DialogRoot>
  );
}

export function ProjectDashboard({
  workspace = "Design studio",
  onSetup,
}: {
  workspace?: string;
  onSetup?: () => void;
}) {
  const [projects, setProjects] = useState(initialProjects);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<string[]>([]);
  const completed = projects.filter((p) => p.done).length;
  const rows = projects.filter(
    (p) =>
      (!filters.length || filters.includes(p.done ? "complete" : "active")) &&
      `${p.name} ${p.owner}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <BaseLayout
      header={
        <>
          <strong>RAI</strong>
          <span className="rai-metadata">{workspace}</span>
          {onSetup && (
            <Button size="sm" variant="secondary" onClick={onSetup}>
              Start over
            </Button>
          )}
        </>
      }
      pageLayout={
        <Container className="rai-template">
          <Stack gap={6}>
            <PageHeader
              title="Projects"
              description="Track work across your studio."
              actions={
                <AddProject
                  onAdd={(name) => {
                    setQuery("");
                    setFilters([]);
                    setProjects((current) => [
                      { id: current.length + 1, name, owner: "You", done: false },
                      ...current,
                    ]);
                  }}
                />
              }
            />
            <Grid minWidth="6.5rem" gap={2}>
              <Card>
                <StatTile label="Total" value={projects.length} />
              </Card>
              <Card>
                <StatTile label="Active" value={projects.length - completed} />
              </Card>
              <Card variant="filled">
                <StatTile label="Complete" value={completed} />
              </Card>
            </Grid>
            <Grid>
              <FieldRoot>
                <FieldLabel>Search projects</FieldLabel>
                <SearchInput
                  value={query}
                  placeholder="Project or owner"
                  onChange={(e) => setQuery(e.currentTarget.value)}
                />
              </FieldRoot>
              <Stack gap={2} align="start">
                <span className="rai-field-label">Status</span>
                <ToggleGroup
                  multiple
                  aria-label="Status"
                  value={filters}
                  onValueChange={setFilters}
                >
                  <ToggleGroupItem value="active">Active</ToggleGroupItem>
                  <ToggleGroupItem value="complete">Complete</ToggleGroupItem>
                </ToggleGroup>
              </Stack>
            </Grid>
            <DataTable
              className="rai-projects"
              caption="Studio projects"
              rows={rows}
              getRowId={(row) => String(row.id)}
              empty="No matches. Try another project name or status."
              columns={[
                {
                  id: "name",
                  header: "Project",
                  cell: (p) => (
                    <>
                      {p.name}
                      <span className="rai-project-owner rai-description">{p.owner}</span>
                    </>
                  ),
                  compare: (a, b) => a.name.localeCompare(b.name),
                },
                {
                  id: "owner",
                  header: "Owner",
                  cell: (p) => p.owner,
                  compare: (a, b) => a.owner.localeCompare(b.owner),
                },
                {
                  id: "status",
                  header: "Status",
                  cell: (p) => (
                    <Badge tone={p.done ? "success" : "neutral"}>
                      {p.done ? "Complete" : "Active"}
                    </Badge>
                  ),
                },
                {
                  id: "action",
                  header: "Action",
                  cell: (p) => (
                    <Button
                      variant="secondary"
                      size="sm"
                      aria-label={`${p.done ? "Reopen" : "Finish"} ${p.name}`}
                      onClick={() =>
                        setProjects((current) =>
                          current.map((item) =>
                            item.id === p.id ? { ...item, done: !item.done } : item,
                          ),
                        )
                      }
                    >
                      {p.done ? "Reopen" : "Finish"}
                    </Button>
                  ),
                },
              ]}
            />
            <output className="rai-metadata">
              {rows.length} of {projects.length} projects
            </output>
          </Stack>
        </Container>
      }
    />
  );
}
