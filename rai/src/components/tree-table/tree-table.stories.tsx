import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import {
  fileAccessors,
  files,
  moveNode,
  withChildren,
  type FileNode,
} from "../../internal/tree/story-data";
import { TreeTable, type TreeTableColumn } from "./tree-table";

const size = new Intl.NumberFormat("en", {
  notation: "compact",
  style: "unit",
  unit: "byte",
  unitDisplay: "narrow",
});

const columns: TreeTableColumn<FileNode>[] = [
  { id: "name", header: "Name", cell: (node) => node.name },
  { id: "kind", header: "Kind", cell: (node) => (node.kind === "folder" ? "Folder" : "File") },
  { id: "size", header: "Size", cell: (node) => (node.size ? size.format(node.size) : "–") },
  { id: "modified", header: "Modified", cell: (node) => node.modified ?? "–", metadata: true },
];

function Files(props: { selectionMode?: "single" | "multiple"; reorder?: boolean }) {
  const [items, setItems] = useState(files);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  return (
    <div style={{ maxInlineSize: "44rem", display: "grid", gap: "0.75rem" }}>
      <TreeTable
        caption="Files"
        columns={columns}
        items={items}
        {...fileAccessors}
        defaultExpandedIds={["documents"]}
        selectionMode={props.selectionMode}
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        onLoadChildren={(node) =>
          new Promise<void>((resolve) =>
            setTimeout(() => {
              setItems((current) =>
                withChildren(current, node.id, [
                  { id: "2024", name: "2024.zip", kind: "file", size: 48_000_000 },
                  { id: "2025", name: "2025.zip", kind: "file", size: 61_000_000 },
                ]),
              );
              resolve();
            }, 800),
          )
        }
        onMove={
          props.reorder ? (move) => setItems((current) => moveNode(current, move)) : undefined
        }
      />
      {props.selectionMode && (
        <p className="rai-description" style={{ margin: 0 }}>
          {selectedIds.length} selected
        </p>
      )}
    </div>
  );
}

const meta = {
  component: TreeTable,
  render: () => <Files />,
} satisfies Meta;
export default meta;
type Story = StoryObj;

export const Default: Story = {};
export const MultipleSelection: Story = { render: () => <Files selectionMode="multiple" /> };
/** Drag the grip, or press Alt with the arrow keys, to move rows. */
export const Reorder: Story = { render: () => <Files reorder /> };
