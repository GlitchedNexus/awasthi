import { Separator } from "@base-ui/react/separator";
import { Pagination, type PaginationProps } from "../pagination/pagination";
import { useRef, useState, type ComponentProps, type ReactNode } from "react";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react";
import { withClassName } from "../../internal/utils/class-name";
import { Checkbox } from "../checkbox/checkbox";
import { Icon } from "../icon/icon";

export type DataTableColumn<Row> = {
  id: string;
  header: string;
  cell: (row: Row) => ReactNode;
  compare?: (a: Row, b: Row) => number;
  metadata?: boolean;
  resize?: { width: number; onWidthChange: (width: number) => void; label?: string };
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
  pagination?: Pick<PaginationProps, "page" | "onPageChange" | "labels" | "aria-label"> & {
    pageSize: number;
  };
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
  pagination,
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
  const sorted = compare
    ? [...rows].sort((a, b) => (sort?.direction === "descending" ? compare(b, a) : compare(a, b)))
    : rows;
  const size = Math.max(1, Math.trunc(pagination?.pageSize ?? 1) || 1);
  const countPages = Math.max(1, Math.ceil(sorted.length / size));
  const page = Math.max(1, Math.min(countPages, Math.trunc(pagination?.page ?? 1) || 1));
  const displayed = pagination ? sorted.slice((page - 1) * size, page * size) : sorted;
  const selected = new Set(selection?.selectedIds);
  const enabledIds = selection
    ? displayed.filter((row) => !selection.isDisabled?.(row)).map(getRowId)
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
    <>
      {" "}
      <div className="rai-table-scroll">
        <table {...props} className={withClassName("rai-table", className)}>
          <caption className="rai-table-caption">{caption}</caption>
          <thead>
            <tr>
              {selection && (
                <th scope="col" className="rai-table-check">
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
                  <th
                    key={column.id}
                    scope="col"
                    aria-sort={direction}
                    style={
                      column.resize
                        ? {
                            width: clamp(column.resize.width),
                            minWidth: clamp(column.resize.width),
                          }
                        : undefined
                    }
                  >
                    {column.compare ? (
                      <button
                        type="button"
                        className="rai-table-sort"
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
                    {column.resize && (
                      <ColumnHandle
                        {...column.resize}
                        label={column.resize.label ?? column.header}
                      />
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
                    <td className="rai-table-check">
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
                    <td key={column.id} className={column.metadata ? "rai-metadata" : undefined}>
                      {column.cell(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
            {!rows.length && (
              <tr>
                <td className="rai-table-empty" colSpan={columns.length + (selection ? 1 : 0)}>
                  {empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {pagination && countPages > 1 && (
        <Pagination
          page={page}
          pageCount={countPages}
          onPageChange={pagination.onPageChange}
          labels={pagination.labels}
          aria-label={pagination["aria-label"]}
        />
      )}
    </>
  );
}

const minWidth = 80,
  maxWidth = 960;
function clamp(width: number) {
  return Math.max(minWidth, Math.min(maxWidth, Math.round(width)));
}

function ColumnHandle({
  width,
  onWidthChange,
  label,
}: NonNullable<DataTableColumn<unknown>["resize"]>) {
  const drag = useRef<{ id: number; x: number; width: number } | null>(null);
  const value = clamp(width);
  const sign = (node: HTMLElement) => (getComputedStyle(node).direction === "rtl" ? -1 : 1);
  return (
    <Separator
      orientation="vertical"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={minWidth}
      aria-valuemax={maxWidth}
      aria-valuenow={value}
      aria-valuetext={value + "px"}
      className="rai-column-handle"
      onKeyDown={(event) => {
        const step = sign(event.currentTarget) * 8;
        switch (event.key) {
          case "Home":
            onWidthChange(minWidth);
            break;
          case "End":
            onWidthChange(maxWidth);
            break;
          case "ArrowLeft":
            onWidthChange(clamp(value - step));
            break;
          case "ArrowRight":
            onWidthChange(clamp(value + step));
            break;
          default:
            return;
        }
        event.preventDefault();
      }}
      onPointerDown={(event) => {
        if (event.button !== 0 || !event.isPrimary) return;
        event.currentTarget.focus();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { id: event.pointerId, x: event.clientX, width: value };
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        if (start?.id === event.pointerId)
          onWidthChange(clamp(start.width + (event.clientX - start.x) * sign(event.currentTarget)));
      }}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
    />
  );
}
