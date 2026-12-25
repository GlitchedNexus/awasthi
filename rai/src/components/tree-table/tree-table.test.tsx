import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, test, vi } from "vite-plus/test";
import { TreeTable, type TreeTableColumn } from "../../index";
import { fileAccessors, files, moveNode, type FileNode } from "../../internal/tree/story-data";

const columns: TreeTableColumn<FileNode>[] = [
  { id: "name", header: "Name", cell: (node) => node.name },
  { id: "kind", header: "Kind", cell: (node) => (node.kind === "folder" ? "Folder" : "File") },
  { id: "modified", header: "Modified", cell: (node) => node.modified ?? "–", metadata: true },
];

function Files(props: { selectionMode?: "single" | "multiple"; onActiveRowChange?: () => void }) {
  const [items, setItems] = useState(files);
  return (
    <TreeTable
      caption="Files"
      columns={columns}
      items={items}
      {...fileAccessors}
      onMove={(move) => setItems((current) => moveNode(current, move))}
      {...props}
    />
  );
}

const row = (name: string) => screen.getByRole("row", { name: new RegExp(`^${name}`) });

test("rows nest under their folders and read their columns", async () => {
  const user = userEvent.setup();
  render(<Files />);
  const grid = screen.getByRole("treegrid", { name: "Files" });
  expect(
    within(grid)
      .getAllByRole("columnheader")
      .map((header) => header.textContent),
  ).toEqual(["Name", "Kind", "Modified"]);
  await user.tab();
  expect(row("Documents")).toHaveFocus();
  expect(row("Documents")).toHaveAttribute("aria-expanded", "false");
  await user.keyboard("{ArrowRight}{ArrowDown}");
  expect(row("CV.pdf")).toHaveFocus();
  expect(row("CV.pdf")).toHaveAttribute("aria-level", "2");
  expect(
    within(row("CV.pdf"))
      .getAllByRole("gridcell")
      .map((cell) => cell.textContent),
  ).toEqual(["CV.pdf", "File", "2026-10-02"]);
});

test("multiple selection marks rows and their contents as selected", async () => {
  const user = userEvent.setup();
  render(<Files selectionMode="multiple" />);
  await user.tab();
  await user.keyboard("{ArrowRight} ");
  expect(row("Documents")).toHaveAttribute("aria-selected", "true");
  expect(row("Notes.txt")).toHaveAttribute("aria-selected", "true");
  await user.click(row("Notes.txt").querySelector(".rai-tree-check")!);
  expect(row("Notes.txt")).toHaveAttribute("aria-selected", "false");
  expect(row("Documents")).toHaveAttribute("aria-selected", "false");
});

test("moving a row by keyboard reorders the table and reports the active row", async () => {
  const user = userEvent.setup();
  const onActiveRowChange = vi.fn();
  render(<Files onActiveRowChange={onActiveRowChange} />);
  await user.tab();
  expect(onActiveRowChange).toHaveBeenLastCalledWith("documents", "focus");
  await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
  const names = screen
    .getAllByRole("row")
    .slice(1)
    .map((each) => within(each).getAllByRole("gridcell")[0]?.textContent);
  expect(names).toEqual(["Photos", "Documents", "Archive", "README.md"]);
  expect(screen.getByText("Moved Documents to the top level, 2 of 4")).toBeInTheDocument();
  await user.tab();
  expect(onActiveRowChange).toHaveBeenLastCalledWith(null, "focus");
});

test("a column's class reaches its header cell as well as its body cells", () => {
  render(
    <TreeTable
      caption="Files"
      columns={[
        { id: "name", header: "Name", cell: (node: FileNode) => node.name },
        {
          id: "size",
          header: "Size",
          cell: () => "1 KB",
          className: "size-column",
          metadata: true,
        },
      ]}
      items={files}
      {...fileAccessors}
    />,
  );
  const header = screen.getByRole("columnheader", { name: "Size" });
  expect(header).toHaveClass("size-column");
  // The metadata text style is for values, not headers.
  expect(header).not.toHaveClass("rai-metadata");
  expect(within(row("Documents")).getAllByRole("gridcell")[1]).toHaveClass("size-column");
});
