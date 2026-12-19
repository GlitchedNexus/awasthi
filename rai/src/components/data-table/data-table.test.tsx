import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vite-plus/test";
import { DataTable, EmptyState, type DataTableColumn } from "../../index";

const projects = ["Signal", "Atlas", "Willow"];
const columns: DataTableColumn<string>[] = [
  { id: "project", header: "Project", cell: (name) => name, compare: (a, b) => a.localeCompare(b) },
];
function Projects({ rows = projects }: { rows?: string[] }) {
  const [ids, setIds] = useState<string[]>(["Hidden"]);
  return (
    <>
      <DataTable
        caption="Projects"
        rows={rows}
        columns={columns}
        getRowId={(name) => name}
        selection={{
          selectedIds: ids,
          onChange: setIds,
          getRowLabel: (name) => name,
          isDisabled: (name) => name === "Willow",
        }}
        empty={<EmptyState title="No projects" />}
      />
      <output aria-label="Selected">{ids.join(", ")}</output>
    </>
  );
}

test("sorting cycles in both directions and restores row order without moving the selection", async () => {
  const user = userEvent.setup();
  render(<Projects />);
  const table = within(screen.getByRole("table", { name: "Projects" }));
  const header = table.getByRole("columnheader", { name: "Project" });
  const names = () =>
    table
      .getAllByRole("cell")
      .map((cell) => cell.textContent)
      .filter(Boolean);
  await user.click(table.getByRole("checkbox", { name: "Select Signal" }));
  await user.click(table.getByRole("button", { name: "Project" }));
  expect(header).toHaveAttribute("aria-sort", "ascending");
  expect(names()).toEqual(["Atlas", "Signal", "Willow"]);
  expect(table.getByRole("checkbox", { name: "Select Signal" })).toBeChecked();
  await user.keyboard("{Enter}");
  expect(header).toHaveAttribute("aria-sort", "descending");
  expect(names()).toEqual(["Willow", "Signal", "Atlas"]);
  await user.keyboard("[Space]");
  expect(header).not.toHaveAttribute("aria-sort");
  expect(names()).toEqual(["Signal", "Atlas", "Willow"]);
});

test("select all only changes enabled rows in the current data", async () => {
  const user = userEvent.setup();
  render(<Projects />);
  const all = screen.getByRole("checkbox", { name: "Select all rows" });
  await user.click(screen.getByRole("checkbox", { name: "Select Atlas" }));
  expect(all).toBePartiallyChecked();
  await user.click(all);
  expect(all).toBeChecked();
  expect(screen.getByRole("checkbox", { name: "Select Willow" })).not.toBeChecked();
  expect(screen.getByRole("checkbox", { name: "Select Signal" })).toBeChecked();
  await user.keyboard("[Space]");
  expect(all).not.toBeChecked();
  expect(screen.getByRole("status", { name: "Selected" })).toHaveTextContent(/^Hidden$/);
});

test("empty results keep a named table, disable bulk selection and show the supplied message", () => {
  render(<Projects rows={[]} />);
  expect(screen.getByRole("checkbox", { name: "Select all rows" })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  expect(screen.getByRole("heading", { name: "No projects" })).toBeVisible();
});

test("bulk selection preserves filtered rows and hides optional cells", async () => {
  const user = userEvent.setup();
  let ids: string[] = [];
  render(
    <DataTable
      caption="Projects"
      rows={projects}
      columns={[...columns, { id: "owner", header: "Owner", cell: () => "Sam" }]}
      hiddenColumnIds={["owner"]}
      filterRow={(row) => row === "Atlas"}
      getRowId={(row) => row}
      selection={{
        selectedIds: ["Willow"],
        onChange: (next) => {
          ids = next;
        },
        getRowLabel: (row) => row,
        selectAllLabel: "Tout sélectionner",
        selectRowLabel: (name) => "Choisir " + name,
      }}
    />,
  );
  expect(screen.queryByText(/Owner|Sam|Willow/)).toBeNull();
  expect(screen.getByRole("checkbox", { name: "Choisir Atlas" })).toBeEnabled();
  await user.click(screen.getByRole("checkbox", { name: "Tout sélectionner" }));
  expect(ids).toEqual(["Willow", "Atlas"]);
});
function Paged() {
  const [ids, setIds] = useState<string[]>(["Willow"]);
  const [page, setPage] = useState(1);
  const [width, setWidth] = useState(140);
  return (
    <>
      <DataTable
        caption="Paged"
        rows={projects}
        getRowId={(row) => row}
        columns={columns.map((column) => ({
          ...column,
          resize: { width, onWidthChange: setWidth },
        }))}
        pagination={{ page, pageSize: 1, onPageChange: setPage }}
        selection={{ selectedIds: ids, getRowLabel: (name) => name, onChange: setIds }}
      />
      <output>{ids.join(",")}</output>
    </>
  );
}
test("sorts before slicing and selects only the current page", async () => {
  const user = userEvent.setup();
  render(<Paged />);
  await user.click(screen.getByRole("button", { name: "Project" }));
  expect(screen.getByText("Atlas")).toBeVisible();
  await user.click(screen.getByRole("checkbox", { name: "Select all rows" }));
  expect(screen.getByText("Willow,Atlas")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByText("Signal")).toBeVisible();
  expect(screen.getByRole("checkbox", { name: "Select all rows" })).not.toBeChecked();
});
test("column width responds to keyboard changes and bounds", async () => {
  const user = userEvent.setup();
  render(<Paged />);
  const handle = screen.getByRole("separator", { name: "Project" });
  handle.focus();
  await user.keyboard("{ArrowRight}");
  expect(handle).toHaveAttribute("aria-valuenow", "148");
  await user.keyboard("{Home}{ArrowLeft}");
  expect(handle).toHaveAttribute("aria-valuenow", "80");
});
