import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vite-plus/test";
import { Button, EmptyState } from "../../index";

test("an empty state explains the next step and exposes the supplied action", async () => {
  const user = userEvent.setup();
  const clear = vi.fn();
  render(
    <EmptyState
      title="No matches"
      description="Try a different filter."
      actions={<Button onClick={clear}>Clear filters</Button>}
    />,
  );
  expect(screen.getByRole("heading", { name: "No matches", level: 2 })).toBeVisible();
  expect(screen.getByText("Try a different filter.")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(clear).toHaveBeenCalledOnce();
});
