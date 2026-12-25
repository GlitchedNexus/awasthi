import type { Meta, StoryObj } from "@storybook/react-vite";
import { FileIcon, FolderIcon, FolderOpenIcon } from "lucide-react";
import { useState } from "react";
import { Icon } from "../icon/icon";
import {
  fileAccessors,
  files,
  moveNode,
  withChildren,
  type FileNode,
} from "../../internal/tree/story-data";
import { TreeList, type TreeListProps } from "./tree-list";

function FileLabel({ node, expanded }: { node: FileNode; expanded: boolean }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
      <Icon icon={node.kind === "file" ? FileIcon : expanded ? FolderOpenIcon : FolderIcon} />
      {node.name}
    </span>
  );
}

function Files(props: Partial<TreeListProps<FileNode>> & { reorder?: boolean }) {
  const [items, setItems] = useState(files);
  const { reorder, ...rest } = props;
  return (
    <div style={{ maxInlineSize: "20rem" }}>
      <TreeList
        aria-label="Files"
        items={items}
        {...fileAccessors}
        renderItem={(node, { expanded }) => <FileLabel node={node} expanded={expanded} />}
        defaultExpandedIds={["documents"]}
        // A real app fetches here; the story waits a moment and fails the first time.
        onLoadChildren={(node) =>
          new Promise<void>((resolve) =>
            setTimeout(() => {
              setItems((current) =>
                withChildren(current, node.id, [
                  { id: "2024", name: "2024.zip", kind: "file" },
                  { id: "2025", name: "2025.zip", kind: "file" },
                ]),
              );
              resolve();
            }, 800),
          )
        }
        onMove={reorder ? (move) => setItems((current) => moveNode(current, move)) : undefined}
        canMove={(_, target) =>
          target.parentId == null || findNode(items, target.parentId)?.kind === "folder"
        }
        {...rest}
      />
    </div>
  );
}

function findNode(nodes: readonly FileNode[], id: string): FileNode | undefined {
  for (const node of nodes) {
    if (node.id === id) return node;
    const found = node.children && findNode(node.children, id);
    if (found) return found;
  }
  return undefined;
}

const meta = {
  component: TreeList,
  render: () => <Files />,
} satisfies Meta;
export default meta;
type Story = StoryObj;

/** Open "Archive" to load its contents. */
export const Default: Story = {};
export const SingleSelection: Story = { render: () => <Files selectionMode="single" /> };
export const MultipleSelection: Story = { render: () => <Files selectionMode="multiple" /> };
/** Drag the grip, or press Alt with the arrow keys, to move files between folders. */
export const Reorder: Story = { render: () => <Files reorder /> };

export const FailedLoad: Story = {
  render: () => (
    <Files
      defaultExpandedIds={["archive"]}
      onLoadChildren={() => Promise.reject(new Error("Offline"))}
    />
  ),
};
