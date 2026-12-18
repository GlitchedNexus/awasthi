import { Checkbox, Stack } from "../../index";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { DataTable, type DataTableColumn } from "./data-table";
import { Badge } from "../badge/badge";
import { EmptyState } from "../empty-state/empty-state";

const builds = [
  { id: "0042", project: "Atlas", duration: 57, success: true },
  { id: "0041", project: "Signal", duration: 108, success: false },
  { id: "0040", project: "Fieldwork", duration: 32, success: true },
];

type Build = (typeof builds)[number];
const columns: DataTableColumn<Build>[] = [
  {
    id: "id",
    header: "Build",
    cell: (row) => row.id,
    metadata: true,
    compare: (a, b) => a.id.localeCompare(b.id),
  },
  {
    id: "name",
    header: "Project",
    cell: (row) => row.project,
    compare: (a, b) => a.project.localeCompare(b.project),
  },
  {
    id: "duration",
    header: "Duration",
    cell: (row) => `${row.duration}s`,
    metadata: true,
    compare: (a, b) => a.duration - b.duration,
  },
  {
    id: "status",
    header: "Status",
    cell: (row) =>
      row.success ? <Badge tone="success">Passed</Badge> : <Badge tone="danger">Failed</Badge>,
  },
];

function BuildHistory({ selectable, empty }: { selectable?: boolean; empty?: boolean }) {
  const [ids, setIds] = useState<string[]>([]);
  return (
    <DataTable
      caption="Build history"
      rows={empty ? [] : builds}
      columns={columns}
      getRowId={(row) => row.id}
      selection={
        selectable
          ? {
              selectedIds: ids,
              onChange: setIds,
              getRowLabel: (row) => `build ${row.id}`,
              isDisabled: (row) => !row.success,
            }
          : undefined
      }
      empty={
        <EmptyState title="No builds yet" description="Push a commit to start your first build." />
      }
    />
  );
}

const meta = { component: BuildHistory } satisfies Meta<typeof BuildHistory>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Selectable: StoryObj<typeof meta> = { args: { selectable: true } };
export const Empty: StoryObj<typeof meta> = { args: { empty: true } };

function FilteredBuilds() {
  const [failed, setFailed] = useState(false);
  const [duration, setDuration] = useState(true);
  return (
    <Stack>
      <label htmlFor="build-failed">
        <Checkbox id="build-failed" checked={failed} onCheckedChange={setFailed} /> Failed only
      </label>
      <label htmlFor="build-duration">
        <Checkbox id="build-duration" checked={duration} onCheckedChange={setDuration} /> Show
        duration
      </label>
      <DataTable
        caption="Build history"
        columns={columns}
        rows={builds}
        getRowId={(row) => row.id}
        hiddenColumnIds={duration ? [] : ["duration"]}
        filterRow={(row) => !failed || !row.success}
      />
    </Stack>
  );
}
export const FilterAndColumns: StoryObj<typeof meta> = { render: () => <FilteredBuilds /> };
function PagedBuilds() {
  const [page, setPage] = useState(1);
  const [width, setWidth] = useState(152);
  return (
    <DataTable
      caption="Paged builds"
      rows={builds}
      getRowId={(row) => row.id}
      columns={columns.map((col) =>
        col.id === "name" ? { ...col, resize: { width, onWidthChange: setWidth } } : col,
      )}
      pagination={{ page, pageSize: 2, onPageChange: setPage }}
    />
  );
}
export const Paged: StoryObj<typeof meta> = { render: () => <PagedBuilds /> };
