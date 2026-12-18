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
