import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { NavigationShell } from "./navigation-shell";
import { Checkbox } from "../checkbox/checkbox";
import { PageHeader } from "../page-header/page-header";
import { Badge } from "../badge/badge";
import { CommandMenu } from "../command-menu/command-menu";
import { DataTable } from "../data-table/data-table";
import { Button } from "../button/button";
import { EmptyState } from "../empty-state/empty-state";

const projects = [
  {
    id: "PRJ-042",
    name: "Atlas",
    status: "In progress",
    owner: "Alex Morgan",
    updated: "14:32 UTC",
  },
  { id: "PRJ-038", name: "Signal", status: "In review", owner: "Sam Park", updated: "13:16 UTC" },
  {
    id: "PRJ-036",
    name: "Fieldwork",
    status: "Complete",
    owner: "Taylor Reed",
    updated: "09:48 UTC",
  },
];

function Projects({ complete }: { complete?: boolean }) {
  const [ids, setIds] = useState<string[]>([]);
  const [selectedOnly, setSelectedOnly] = useState(false);
  const rows = projects.filter(
    (project) => complete === undefined || (project.status === "Complete") === complete,
  );
  return (
    <div className="shell-example">
      <PageHeader
        title="Projects"
        actions={
          <>
            <span className="rai-metadata">{ids.length} selected</span>
            <CommandMenu
              commands={[
                {
                  id: "select",
                  label: "Select all projects",
                  onSelect: () => setIds(rows.map((row) => row.id)),
                },
                {
                  id: "clear",
                  label: "Clear selection",
                  disabled: !ids.length,
                  onSelect: () => setIds([]),
                },
                {
                  id: "filter",
                  label: selectedOnly ? "Show all projects" : "Show selected only",
                  onSelect: () => setSelectedOnly(!selectedOnly),
                },
              ]}
            />
          </>
        }
      />
      {selectedOnly && (
        <div>
          <Button size="sm" variant="secondary" onClick={() => setSelectedOnly(false)}>
            Show all projects
          </Button>
        </div>
      )}
      <DataTable
        caption="Projects"
        rows={selectedOnly ? rows.filter((row) => ids.includes(row.id)) : rows}
        columns={[
          {
            id: "project",
            header: "Project",
            cell: (row) => row.name,
            compare: (a, b) => a.name.localeCompare(b.name),
          },
          {
            id: "status",
            header: "Status",
            cell: (row) => (
              <Badge
                tone={
                  row.status === "Complete"
                    ? "success"
                    : row.status === "In review"
                      ? "info"
                      : "neutral"
                }
              >
                {row.status}
              </Badge>
            ),
          },
          {
            id: "owner",
            header: "Owner",
            cell: (row) => row.owner,
            compare: (a, b) => a.owner.localeCompare(b.owner),
          },
          { id: "id", header: "ID", cell: (row) => row.id, metadata: true },
          {
            id: "updated",
            header: "Updated",
            cell: (row) => row.updated,
            metadata: true,
            compare: (a, b) => a.updated.localeCompare(b.updated),
          },
        ]}
        getRowId={(row) => row.id}
        selection={{ selectedIds: ids, onChange: setIds, getRowLabel: (row) => row.name }}
        empty={
          <EmptyState
            title="No projects selected"
            description="Show all projects to select rows."
          />
        }
      />
    </div>
  );
}

const meta = {
  id: "components-navigation-shell",
  title: "Layout/Navigation Shell",
  component: NavigationShell,
  tags: ["!autodocs"],
  parameters: { layout: "fullscreen" },
  args: {
    logo: "RAI",
    pages: [
      {
        id: "projects",
        label: "Projects",
        tabs: [
          { id: "all", label: "All projects", pageLayout: <Projects /> },
          { id: "active", label: "Active", pageLayout: <Projects complete={false} /> },
          { id: "complete", label: "Completed", pageLayout: <Projects complete /> },
        ],
      },
      {
        id: "team",
        label: "Team",
        tabs: [
          {
            id: "members",
            label: "Members",
            pageLayout: (
              <div className="shell-example">
                <PageHeader title="Members" />
                <p>Alex Morgan · Designer</p>
                <p>Sam Park · Engineer</p>
              </div>
            ),
          },
          {
            id: "invites",
            label: "Invitations",
            pageLayout: (
              <div className="shell-example">
                <PageHeader title="Invitations" />
                <EmptyState title="No pending invitations" />
              </div>
            ),
          },
        ],
      },
      {
        id: "settings",
        label: "Settings",
        pageLayout: (
          <div className="shell-example">
            <PageHeader title="Settings" />
            <label htmlFor="digest">
              <Checkbox id="digest" /> Weekly project digest
            </label>
          </div>
        ),
      },
    ],
  },
} satisfies Meta<typeof NavigationShell>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Expanded: Story = { args: { defaultOpen: true } };
export const WithoutTabs: Story = {
  args: { pages: meta.args.pages.filter((page) => page.id === "settings") },
};
export const Grouped: Story = {
  args: {
    pages: meta.args.pages.map((page, index) => ({
      ...page,
      group: index === 0 ? "Workspace" : "Administration",
    })),
  },
};
