import type { CSSProperties, ReactNode } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { useTree, type TreeOptions } from "../../internal/tree/tree-core";
import { TreeRowLead, TreeStatus, rowClick } from "../../internal/tree/tree-parts";

export type TreeListProps<Item> = TreeOptions<Item> & {
  /** Names the tree, such as "Files". */
  "aria-label": string;
  /** Renders an item's content, such as an icon and its label. Defaults to the label. */
  renderItem?: (
    item: Item,
    state: { expanded: boolean; selected: boolean; level: number },
  ) => ReactNode;
  className?: string;
};

/**
 * A single-column tree, such as nested navigation or a file browser. It takes one tab stop and
 * follows the WAI-ARIA tree keyboard pattern.
 */
export function TreeList<Item>({ renderItem, className, ...props }: TreeListProps<Item>) {
  const tree = useTree(props);
  const { selectionMode } = tree;
  return (
    <div className={withClassName("rai-tree-root", className)}>
      <div
        role="tree"
        aria-label={props["aria-label"]}
        aria-multiselectable={selectionMode === "multiple" || undefined}
        className="rai-tree"
        data-drag-active={tree.dragging || undefined}
      >
        {tree.rows.map((row) =>
          row.kind === "item" ? (
            <div
              key={row.id}
              role="treeitem"
              {...tree.rowProps(row)}
              tabIndex={tree.tabIndexOf(row)}
              onKeyDown={tree.onKeyDown}
              aria-setsize={row.setsize}
              aria-posinset={row.posinset}
              aria-expanded={row.expandable ? row.expanded : undefined}
              aria-selected={selectionMode === "single" ? tree.selected.has(row.id) : undefined}
              aria-checked={selectionMode === "multiple" ? tree.checkedState(row.id) : undefined}
              aria-busy={tree.isLoading(row.id) || undefined}
              className="rai-tree-item"
              style={{ "--rai-tree-level": row.level } as CSSProperties}
              onClick={rowClick(tree, row)}
            >
              <TreeRowLead tree={tree} row={row} />
              <span className="rai-tree-label">
                {renderItem?.(row.item, {
                  expanded: row.expanded,
                  selected: tree.selected.has(row.id),
                  level: row.level,
                }) ?? props.getItemLabel(row.item)}
              </span>
            </div>
          ) : (
            <div
              key={row.id}
              role="treeitem"
              {...tree.rowProps(row)}
              tabIndex={tree.tabIndexOf(row)}
              onKeyDown={tree.onKeyDown}
              aria-disabled={row.kind === "loading" || undefined}
              className="rai-tree-item rai-tree-status"
              data-status={row.kind}
              style={{ "--rai-tree-level": row.level } as CSSProperties}
              onClick={() => tree.activate(row)}
            >
              <span className="rai-tree-toggle" aria-hidden="true" />
              <span className="rai-tree-label">
                <TreeStatus tree={tree} row={row} />
              </span>
            </div>
          ),
        )}
      </div>
      <div className="rai-tree-announcement" aria-live="polite">
        {tree.announcement}
      </div>
    </div>
  );
}
