import type { CSSProperties, ReactNode, Ref } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { useTree, type TreeOptions } from "../../internal/tree/tree-core";
import { TreeRowLead, TreeStatus, rowClick } from "../../internal/tree/tree-parts";
import type { TreeState, TreeStatusRow } from "../../internal/tree/tree-core";

export type TreeTableColumn<Item> = {
  id: string;
  header: ReactNode;
  cell: (item: Item) => ReactNode;
  /** A fixed width such as "12rem". Sticky columns need one. */
  width?: string;
  /** Applies to the column's header and body cells. */
  className?: string;
  /** Show the cell in the small monospaced metadata style. */
  metadata?: boolean;
};

export type TreeTableProps<Item> = TreeOptions<Item> & {
  /** Names the table for assistive technology. */
  caption: string;
  /** The first column holds the tree: indent, expand toggle and checkbox, then its cell. */
  columns: readonly TreeTableColumn<Item>[];
  /** Fixes every row to one line of this height in pixels, with long text cut short. */
  rowHeight?: number;
  /** Keeps this many leading columns in place while the table scrolls sideways. */
  stickyColumns?: number;
  /** Content laid over the rows, under sticky columns and the header, such as chart marks. */
  overlay?: ReactNode;
  /** Content laid under the rows, such as shading. Row backgrounds paint over it. */
  underlay?: ReactNode;
  /**
   * Called when focus or the pointer moves to a row, or leaves the table with null. `source`
   * says which, so pointer and focus can be tracked apart.
   */
  onActiveRowChange?: (id: string | null, source: "focus" | "pointer") => void;
  scrollRef?: Ref<HTMLDivElement>;
  className?: string;
};

/** A table whose rows nest and collapse. It takes one tab stop and moves between rows. */
export function TreeTable<Item>({
  caption,
  columns,
  rowHeight,
  stickyColumns = 0,
  overlay,
  underlay,
  onActiveRowChange,
  scrollRef,
  className,
  ...props
}: TreeTableProps<Item>) {
  const tree = useTree(props);
  const { selectionMode } = tree;
  const sticky = (index: number): CSSProperties | undefined =>
    index < stickyColumns
      ? {
          insetInlineStart: `calc(0px${columns
            .slice(0, index)
            .map((column) => ` + ${column.width ?? "0px"}`)
            .join("")})`,
        }
      : undefined;
  const cellClass = (index: number, column?: TreeTableColumn<Item>) =>
    [
      index < stickyColumns ? "rai-tree-sticky" : undefined,
      column?.metadata ? "rai-metadata" : undefined,
      column?.className,
    ]
      .filter(Boolean)
      .join(" ") || undefined;
  // With a width on every column the table keeps exactly those widths, so offsets stay exact.
  const widths = columns.map((column) => column.width);
  const tableStyle: CSSProperties | undefined = widths.every(Boolean)
    ? { tableLayout: "fixed", inlineSize: `calc(${widths.join(" + ")})` }
    : undefined;
  // Header cells take the column's class too, but not the metadata text style.
  const headerClass = (index: number, column: TreeTableColumn<Item>) =>
    [index < stickyColumns ? "rai-tree-sticky" : undefined, column.className]
      .filter(Boolean)
      .join(" ") || undefined;
  const rowStyle = (level: number) =>
    ({ "--rai-tree-level": level, blockSize: rowHeight }) as CSSProperties;

  return (
    <div className={withClassName("rai-tree-table-root", className)}>
      <div className="rai-tree-table-scroll" ref={scrollRef} data-rai-tree-scroll>
        <div className="rai-tree-table-frame" data-fixed-rows={rowHeight ? true : undefined}>
          {underlay}
          <table
            // The WAI-ARIA treegrid pattern builds on a native table, keeping its header semantics.
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role
            role="treegrid"
            aria-label={caption}
            aria-multiselectable={selectionMode === "multiple" || undefined}
            className="rai-table rai-tree-table"
            style={tableStyle}
            data-drag-active={tree.dragging || undefined}
            onPointerLeave={() => onActiveRowChange?.(null, "pointer")}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                onActiveRowChange?.(null, "focus");
            }}
          >
            <thead>
              <tr>
                {columns.map((column, index) => (
                  <th
                    key={column.id}
                    scope="col"
                    className={headerClass(index, column)}
                    style={{ ...sticky(index), inlineSize: column.width }}
                  >
                    {column.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tree.rows.map((row) =>
                row.kind === "item" ? (
                  <tr
                    key={row.id}
                    {...tree.rowProps(row)}
                    tabIndex={tree.tabIndexOf(row)}
                    onKeyDown={tree.onKeyDown}
                    onFocus={() => {
                      tree.rowProps(row).onFocus();
                      onActiveRowChange?.(row.id, "focus");
                    }}
                    onPointerEnter={() => onActiveRowChange?.(row.id, "pointer")}
                    aria-setsize={row.setsize}
                    aria-posinset={row.posinset}
                    aria-expanded={row.expandable ? row.expanded : undefined}
                    aria-selected={
                      selectionMode === "none" ? undefined : tree.checkedState(row.id) === true
                    }
                    aria-busy={tree.isLoading(row.id) || undefined}
                    className="rai-tree-row"
                    style={rowStyle(row.level)}
                    onClick={rowClick(tree, row)}
                  >
                    {columns.map((column, index) => (
                      <td
                        key={column.id}
                        // Browsers already expose these as gridcells; saying so keeps every tool in step.
                        // oxlint-disable-next-line jsx-a11y/no-redundant-roles
                        role="gridcell"
                        className={cellClass(index, column)}
                        style={sticky(index)}
                      >
                        {index === 0 ? (
                          <div className="rai-tree-cell">
                            <TreeRowLead tree={tree} row={row} />
                            <span className="rai-tree-label">{column.cell(row.item)}</span>
                          </div>
                        ) : (
                          column.cell(row.item)
                        )}
                      </td>
                    ))}
                  </tr>
                ) : (
                  <tr
                    key={row.id}
                    {...tree.rowProps(row)}
                    tabIndex={tree.tabIndexOf(row)}
                    onKeyDown={tree.onKeyDown}
                    aria-disabled={row.kind === "loading" || undefined}
                    className="rai-tree-row rai-tree-status"
                    data-status={row.kind}
                    style={rowStyle(row.level)}
                    onClick={() => tree.activate(row)}
                  >
                    <td className={cellClass(0)} style={sticky(0)}>
                      {statusCell(tree, row)}
                    </td>
                    {columns.length > 1 && <td colSpan={columns.length - 1}>{null}</td>}
                  </tr>
                ),
              )}
            </tbody>
          </table>
          {overlay}
        </div>
      </div>
      <div className="rai-tree-announcement" aria-live="polite">
        {tree.announcement}
      </div>
    </div>
  );
}

function statusCell<Item>(tree: TreeState<Item>, row: TreeStatusRow) {
  return (
    <div className="rai-tree-cell">
      <span className="rai-tree-toggle" aria-hidden="true" />
      <span className="rai-tree-label">
        <TreeStatus tree={tree} row={row} />
      </span>
    </div>
  );
}
