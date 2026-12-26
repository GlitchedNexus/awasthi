import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vite-plus/test";
import { FilterBar } from "../../index";
test("reset clears search, requests filter reset and focuses search", async () => {
  const change = vi.fn(),
    reset = vi.fn(),
    user = userEvent.setup();
  render(<FilterBar label="Find projects" query="abc" onQueryChange={change} onReset={reset} />);
  const search = screen.getByRole("searchbox", { name: "Find projects" });
  await user.type(search, "d");
  expect(change).toHaveBeenCalledWith("abcd");
  await user.click(screen.getByRole("button", { name: "Reset filters" }));
  expect(change).toHaveBeenLastCalledWith("");
  expect(reset).toHaveBeenCalledOnce();
  expect(search).toHaveFocus();
});

test("search alone follows the parent query without a reset action", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  const { rerender } = render(<FilterBar label="Find projects" query="" onQueryChange={change} />);
  const input = screen.getByRole("searchbox", { name: "Find projects" });
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
  await user.type(input, "a");
  expect(change).toHaveBeenCalledWith("a");
  expect(input).toHaveValue("");
  rerender(<FilterBar label="Find projects" query="Atlas" onQueryChange={change} />);
  expect(input).toHaveValue("Atlas");
});

test("keyboard reset clears the query before resetting filters without submitting the form", async () => {
  const user = userEvent.setup();
  const submit = vi.fn((event: React.FormEvent) => event.preventDefault());
  const calls: string[] = [];
  render(
    <form onSubmit={submit}>
      <FilterBar
        label="Applications"
        query="Atlas"
        onQueryChange={(query) => calls.push(query)}
        onReset={() => calls.push("reset")}
        resetLabel="Clear filters"
      >
        <input type="checkbox" aria-label="Live" />
      </FilterBar>
    </form>,
  );
  await user.tab();
  const search = screen.getByRole("searchbox");
  expect(search).toHaveFocus();
  await user.tab();
  expect(screen.getByRole("checkbox")).toHaveFocus();
  await user.tab();
  expect(screen.getByRole("button", { name: "Clear filters" })).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(calls).toEqual(["", "reset"]);
  expect(search).toHaveFocus();
  expect(submit).not.toHaveBeenCalled();
});
