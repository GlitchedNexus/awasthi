import { useState, type ComponentProps, type ReactNode } from "react";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react";
import { withClassName } from "../../class-name";
import { Checkbox } from "../checkbox/checkbox";
import { Icon } from "../icon/icon";

export type DataTableColumn<Row> = {
  id: string;
  header: string;
  cell: (row: Row) => ReactNode;
  compare?: (a: Row, b: Row) => number;
  metadata?: boolean;
};

export type DataTableSelection<Row> = {
  selectAllLabel?: string;
  selectRowLabel?: (name: string) => string;
  selectedIds: readonly string[];
  onChange: (ids: string[]) => void;
  getRowLabel: (row: Row) => string;
  isDisabled?: (row: Row) => boolean;
};

export type DataTableProps<Row> = Omit<ComponentProps<"table">, "children"> & {
  caption: string;
  columns: readonly DataTableColumn<Row>[];
  hiddenColumnIds?: readonly string[];
  filterRow?: (row: Row) => boolean;
  rows: readonly Row[];
  getRowId: (row: Row) => string;
  selection?: DataTableSelection<Row>;
  empty?: ReactNode;
};

type Sort = { id: string; direction: "ascending" | "descending" };

export function DataTable<Row>({
  caption,
  columns: allColumns,
  rows: allRows,
  hiddenColumnIds,
  filterRow,
  getRowId,
  selection,
  empty = "No results",
  className,
  ...props
}: DataTableProps<Row>) {
  const [sort, setSort] = useState<Sort>();
  const columns = hiddenColumnIds
    ? allColumns.filter((column) => !hiddenColumnIds.includes(column.id))
    : allColumns;
  const rows = filterRow ? allRows.filter(filterRow) : allRows;
  const compare = columns.find((column) => column.id === sort?.id)?.compare;
  const displayed = compare
    ? [...rows].sort((a, b) => (sort?.direction === "descending" ? compare(b, a) : compare(a, b)))
    : rows;
  const selected = new Set(selection?.selectedIds);
  const enabledIds = selection
    ? rows.filter((row) => !selection.isDisabled?.(row)).map(getRowId)
    : [];
  const count = enabledIds.filter((id) => selected.has(id)).length;

  function toggle(ids: string[], checked: boolean) {
    const next = new Set(selected);
    for (const id of ids) {
      if (checked) next.add(id);
      else next.delete(id);
    }
    selection?.onChange([...next]);
  }

  function sortBy(id: string) {
    if (sort?.id !== id) setSort({ id, direction: "ascending" });
    else if (sort.direction === "ascending") setSort({ id, direction: "descending" });
    else setSort(undefined);
  }

  return (
    <div className="zai-table-scroll">
      <table {...props} className={withClassName("zai-table", className)}>
        <caption className="zai-table-caption">{caption}</caption>
        <thead>
          <tr>
            {selection && (
              <th scope="col" className="zai-table-check">
                <Checkbox
                  aria-label={selection.selectAllLabel ?? "Select all rows"}
                  disabled={!enabledIds.length}
                  checked={count > 0 && count === enabledIds.length}
                  indeterminate={count > 0 && count < enabledIds.length}
                  onCheckedChange={(checked) => toggle(enabledIds, checked)}
                />
              </th>
            )}
            {columns.map((column) => {
              const direction =
                column.compare && sort?.id === column.id ? sort.direction : undefined;
              return (
                <th key={column.id} scope="col" aria-sort={direction}>
                  {column.compare ? (
                    <button
                      type="button"
                      className="zai-table-sort"
                      onClick={() => sortBy(column.id)}
                    >
                      {column.header}
                      <Icon
                        icon={
                          direction === "ascending"
                            ? ArrowUpIcon
                            : direction === "descending"
                              ? ArrowDownIcon
                              : ArrowUpDownIcon
                        }
                      />
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {displayed.map((row) => {
            const id = getRowId(row);
            return (
              <tr key={id} data-selected={selected.has(id) || undefined}>
                {selection && (
                  <td className="zai-table-check">
                    <Checkbox
                      aria-label={
                        selection.selectRowLabel?.(selection.getRowLabel(row)) ??
                        `Select ${selection.getRowLabel(row)}`
                      }
                      checked={selected.has(id)}
                      disabled={selection.isDisabled?.(row)}
                      onCheckedChange={(checked) => toggle([id], checked)}
                    />
                  </td>
                )}
                {columns.map((column) => (
                  <td key={column.id} className={column.metadata ? "zai-metadata" : undefined}>
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            );
          })}
          {!rows.length && (
            <tr>
              <td className="zai-table-empty" colSpan={columns.length + (selection ? 1 : 0)}>
                {empty}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
