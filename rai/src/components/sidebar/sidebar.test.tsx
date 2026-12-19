import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vite-plus/test";
import userEvent from "@testing-library/user-event";
import { Sidebar } from "../../index";
test("sidebar keeps link semantics and native button actions", async () => {
  const user = userEvent.setup();
  const action = vi.fn();
  render(
    <Sidebar aria-label="Library">
      <a href="/files" aria-current="page">
        Files
      </a>
      <button type="button" onClick={action}>
        Settings
      </button>
    </Sidebar>,
  );
  expect(screen.getByRole("navigation", { name: "Library" })).toContainElement(
    screen.getByRole("link", { name: "Files", current: "page" }),
  );
  await user.tab();
  await user.tab();
  await user.keyboard("{Enter}");
  expect(action).toHaveBeenCalledOnce();
});
