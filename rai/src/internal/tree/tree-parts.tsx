import type { ReactNode } from "react";
import {
  CheckIcon,
  ChevronRightIcon,
  GripVerticalIcon,
  LoaderCircleIcon,
  MinusIcon,
} from "lucide-react";
import { Icon } from "../../components/icon/icon";
import type { TreeItemRow, TreeState, TreeStatusRow } from "./tree-core";

/** The leading controls of a tree row: grip, expand toggle and checkbox. */
export function TreeRowLead<Item>({
  tree,
  row,
}: {
  tree: TreeState<Item>;
  row: TreeItemRow<Item>;
}) {
  const checked = tree.selectionMode === "multiple" ? tree.checkedState(row.id) : undefined;
  return (
    <>
      {tree.reorderable && (
        // Pointer users drag the grip. Keyboard users press Alt with the arrow keys instead.
        <span className="rai-tree-grip" aria-hidden="true" {...tree.gripProps(row.id)}>
          <Icon icon={GripVerticalIcon} />
        </span>
      )}
      <span
        className="rai-tree-toggle"
        aria-hidden="true"
        data-expanded={row.expanded || undefined}
        onClick={(event) => {
          if (!row.expandable) return;
          event.stopPropagation();
          tree.setExpanded(row.id, !row.expanded);
        }}
      >
        {row.expandable &&
          (tree.isLoading(row.id) ? (
            <Icon icon={LoaderCircleIcon} className="rai-tree-spinner" />
          ) : (
            <Icon icon={ChevronRightIcon} directional />
          ))}
      </span>
      {checked !== undefined && (
        <span
          className="rai-checkbox rai-tree-check"
          aria-hidden="true"
          data-checked={checked === true || undefined}
          data-indeterminate={checked === "mixed" || undefined}
          onClick={(event) => {
            event.stopPropagation();
            tree.focus(row.id);
            tree.toggleSelected(row.id);
          }}
        >
          {checked !== false && (
            <span
              className="rai-checkbox-indicator"
              data-indeterminate={checked === "mixed" || undefined}
            >
              <Icon icon={checked === "mixed" ? MinusIcon : CheckIcon} />
            </span>
          )}
        </span>
      )}
    </>
  );
}

/** The text of a loading or failed branch. A failed branch retries on Enter or click. */
export function TreeStatus<Item>({
  tree,
  row,
}: {
  tree: TreeState<Item>;
  row: TreeStatusRow;
}): ReactNode {
  return row.kind === "loading" ? (
    tree.labels.loading
  ) : (
    <>
      {tree.labels.loadError} <span className="rai-tree-retry">{tree.labels.retry}</span>
    </>
  );
}

export function rowClick<Item>(tree: TreeState<Item>, row: TreeItemRow<Item>) {
  return () => {
    if (tree.selectionMode === "single") tree.toggleSelected(row.id);
    tree.activate(row);
  };
}
