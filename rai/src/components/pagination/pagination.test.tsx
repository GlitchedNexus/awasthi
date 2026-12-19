import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, test, vi } from "vite-plus/test";
import { Pagination, type PaginationProps } from "../../index";

function Controlled(props: Omit<PaginationProps, "page" | "onPageChange"> & { initial: number }) {
  const { initial, ...rest } = props;
  const [page, setPage] = useState(initial);
  return <Pagination {...rest} page={page} onPageChange={setPage} />;
}

function visiblePages() {
  const nav = screen.getByRole("navigation", { name: "Pagination" });
  // Gaps are hidden from assistive technology, so read every list item from the DOM.
  return Array.from(nav.querySelectorAll("li"), (item) => item.textContent);
}

test("numbered pages keep a fixed shape with gaps and mark the current page", async () => {
  const user = userEvent.setup();
  render(<Controlled initial={1} pageCount={12} />);
  expect(visiblePages()).toEqual(["1", "2", "3", "4", "5", "…", "12"]);
  expect(screen.getByRole("button", { name: "Page 1" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("button", { name: "Previous" })).toHaveAttribute("aria-disabled", "true");

  await user.click(screen.getByRole("button", { name: "Page 5" }));
  expect(visiblePages()).toEqual(["1", "…", "4", "5", "6", "…", "12"]);
  expect(screen.getByText("Page 5 of 12")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Page 12" }));
  expect(visiblePages()).toEqual(["1", "…", "8", "9", "10", "11", "12"]);
  expect(screen.getByRole("button", { name: "Page 12" })).toHaveAttribute("aria-current", "page");
});

test("keyboard paging keeps focus on Next when it becomes unavailable on the last page", async () => {
  const user = userEvent.setup();
  render(<Controlled initial={2} pageCount={3} />);
  const nextButton = screen.getByRole("button", { name: "Next" });
  nextButton.focus();
  await user.keyboard("{Enter}");
  expect(screen.getByRole("button", { name: "Page 3" })).toHaveAttribute("aria-current", "page");
  expect(nextButton).toHaveFocus();
  expect(nextButton).toHaveAttribute("aria-disabled", "true");
  await user.keyboard("{Enter}");
  expect(screen.getByText("Page 3 of 3")).toBeInTheDocument();
});

test("cursor pagination without a total relies on hasNextPage and shows the page", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  const { rerender } = render(<Pagination page={1} hasNextPage onPageChange={change} />);
  expect(screen.queryByRole("list")).toBeNull();
  expect(screen.getByText("Page 1")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(change).toHaveBeenCalledExactlyOnceWith(2);
  rerender(<Pagination page={2} hasNextPage={false} onPageChange={change} />);
  expect(screen.getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "true");
  await user.click(screen.getByRole("button", { name: "Previous" }));
  expect(change).toHaveBeenLastCalledWith(1);
});

test("labels can be translated", () => {
  render(
    <Pagination
      aria-label="Seiten"
      page={2}
      pageCount={4}
      onPageChange={() => {}}
      labels={{
        previous: "Zurück",
        next: "Weiter",
        page: (page) => `Seite ${page}`,
        status: (page, count) => `Seite ${page} von ${count}`,
      }}
    />,
  );
  const nav = screen.getByRole("navigation", { name: "Seiten" });
  expect(within(nav).getByRole("button", { name: "Seite 2" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  expect(within(nav).getByRole("button", { name: "Zurück" })).toBeEnabled();
  expect(within(nav).getByText("Seite 2 von 4")).toBeInTheDocument();
});
