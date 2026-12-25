// Sample data and helpers for tree stories and tests.
import type { TreeMove } from "./tree-core";

export type FileNode = {
  id: string;
  name: string;
  kind: "folder" | "file";
  size?: number;
  modified?: string;
  children?: FileNode[];
  /** A folder whose contents load when it opens. */
  lazy?: boolean;
};

export const files: FileNode[] = [
  {
    id: "documents",
    name: "Documents",
    kind: "folder",
    modified: "2026-11-30",
    children: [
      { id: "cv", name: "CV.pdf", kind: "file", size: 182_000, modified: "2026-10-02" },
      { id: "notes", name: "Notes.txt", kind: "file", size: 4_200, modified: "2026-11-30" },
      {
        id: "taxes",
        name: "Taxes",
        kind: "folder",
        modified: "2026-04-14",
        children: [
          {
            id: "return",
            name: "Return 2025.pdf",
            kind: "file",
            size: 912_000,
            modified: "2026-04-14",
          },
        ],
      },
    ],
  },
  {
    id: "photos",
    name: "Photos",
    kind: "folder",
    modified: "2026-08-21",
    children: [
      { id: "beach", name: "Beach.jpg", kind: "file", size: 3_400_000, modified: "2026-08-21" },
      { id: "city", name: "City.jpg", kind: "file", size: 2_900_000, modified: "2026-08-19" },
    ],
  },
  { id: "archive", name: "Archive", kind: "folder", modified: "2025-12-31", lazy: true },
  { id: "readme", name: "README.md", kind: "file", size: 1_100, modified: "2026-12-01" },
];

export const fileAccessors = {
  getItemId: (node: FileNode) => node.id,
  getItemLabel: (node: FileNode) => node.name,
  getChildren: (node: FileNode) => node.children,
  hasChildren: (node: FileNode) => node.lazy === true,
};

/** Moves a node within a nested `children` tree, as an app's `onMove` would. */
export function moveNode(nodes: FileNode[], move: TreeMove): FileNode[] {
  let moving: FileNode | undefined;
  const remove = (list: FileNode[]): FileNode[] =>
    list.flatMap((node) => {
      if (node.id === move.id) {
        moving = node;
        return [];
      }
      return node.children ? [{ ...node, children: remove(node.children) }] : [node];
    });
  const without = remove(nodes);
  if (!moving) return nodes;
  const placed = moving;
  const insert = (list: FileNode[], parentId: string | null): FileNode[] => {
    const next =
      parentId === move.parentId
        ? [...list.slice(0, move.index), placed, ...list.slice(move.index)]
        : list;
    return next.map((node) =>
      node.children || node.id === move.parentId
        ? { ...node, children: insert(node.children ?? [], node.id) }
        : node,
    );
  };
  return insert(without, null);
}

/** Adds children to a node, as an app's `onLoadChildren` would after fetching them. */
export function withChildren(nodes: FileNode[], id: string, children: FileNode[]): FileNode[] {
  return nodes.map((node) =>
    node.id === id
      ? { ...node, children, lazy: false }
      : node.children
        ? { ...node, children: withChildren(node.children, id, children) }
        : node,
  );
}
