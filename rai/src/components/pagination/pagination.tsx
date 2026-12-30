import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Icon } from "../icon/icon";
import { Button } from "../button/button";

export type PaginationLabels = {
  previous?: string;
  next?: string;
  page?: (page: number) => string;
  status?: (page: number, pageCount?: number) => string;
};

export type PaginationProps = Omit<ComponentProps<"nav">, "onChange"> & {
  /** The current page, starting at 1. */
  page: number;
  /** Total pages. Leave it out for cursor pagination and use `hasNextPage` instead. */
  pageCount?: number;
  /** Whether a later page exists, when the total is unknown. */
  hasNextPage?: boolean;
  onPageChange: (page: number) => void;
  /** Page numbers to show on each side of the current page. */
  siblingCount?: number;
  labels?: PaginationLabels;
};

type PageEntry = number | "start-gap" | "end-gap";

function range(start: number, end: number) {
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

/** Returns the page numbers to show, with gaps, keeping the list the same length as you page. */
function getPageEntries(page: number, pageCount: number, siblingCount = 1): PageEntry[] {
  const slots = siblingCount * 2 + 5;
  if (pageCount <= slots) return range(1, pageCount);
  const start = Math.max(page - siblingCount, 1);
  const end = Math.min(page + siblingCount, pageCount);
  const edge = slots - 2;
  if (start <= 3) return [...range(1, edge), "end-gap", pageCount];
  if (end >= pageCount - 2) return [1, "start-gap", ...range(pageCount - edge + 1, pageCount)];
  return [1, "start-gap", ...range(start, end), "end-gap", pageCount];
}

export function Pagination({
  page,
  pageCount,
  hasNextPage,
  onPageChange,
  siblingCount = 1,
  labels,
  className,
  "aria-label": label = "Pagination",
  ...props
}: PaginationProps) {
  const previous = labels?.previous ?? "Previous";
  const next = labels?.next ?? "Next";
  const pageLabel = labels?.page ?? ((value: number) => `Page ${value}`);
  const status =
    labels?.status ??
    ((value: number, count?: number) =>
      count == null ? `Page ${value}` : `Page ${value} of ${count}`);
  const canGoBack = page > 1;
  const canGoForward = pageCount == null ? hasNextPage === true : page < pageCount;

  return (
    <nav {...props} aria-label={label} className={withClassName("rai-pagination", className)}>
      <Button
        size="sm"
        variant="secondary"
        disabled={!canGoBack}
        focusableWhenDisabled
        onClick={() => onPageChange(page - 1)}
      >
        <Icon icon={ChevronLeftIcon} directional />
        {previous}
      </Button>
      {pageCount != null && (
        <ol className="rai-pagination-pages">
          {getPageEntries(page, pageCount, siblingCount).map((entry) =>
            typeof entry === "number" ? (
              <li key={entry}>
                <Button
                  size="sm"
                  variant={entry === page ? "primary" : "secondary"}
                  className="rai-pagination-page"
                  aria-label={pageLabel(entry)}
                  aria-current={entry === page ? "page" : undefined}
                  onClick={() => {
                    if (entry !== page) onPageChange(entry);
                  }}
                >
                  {entry}
                </Button>
              </li>
            ) : (
              <li key={entry} aria-hidden="true" className="rai-pagination-gap">
                …
              </li>
            ),
          )}
        </ol>
      )}
      <p className="rai-pagination-status" aria-live="polite" data-has-pages={pageCount != null}>
        {status(page, pageCount)}
      </p>
      <Button
        size="sm"
        variant="secondary"
        disabled={!canGoForward}
        focusableWhenDisabled
        onClick={() => onPageChange(page + 1)}
      >
        {next}
        <Icon icon={ChevronRightIcon} directional />
      </Button>
    </nav>
  );
}
