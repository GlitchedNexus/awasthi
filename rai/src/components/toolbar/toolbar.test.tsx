import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vite-plus/test";
import userEvent from "@testing-library/user-event";
import { Toolbar, ToolbarButton } from "../../index";
test.each([
  ["horizontal", "{ArrowRight}"],
  ["vertical", "{ArrowDown}"],
] as const)(
  "a %s toolbar moves focus and activates the selected action",
  async (orientation, key) => {
    const user = userEvent.setup();
    const action = vi.fn();
    render(
      <Toolbar aria-label="View" orientation={orientation}>
        <ToolbarButton>List</ToolbarButton>
        <ToolbarButton onClick={action}>Grid</ToolbarButton>
      </Toolbar>,
    );
    expect(screen.getByRole("toolbar", { name: "View" })).toBeVisible();
    await user.tab();
    expect(screen.getByRole("button", { name: "List" })).toHaveFocus();
    await user.keyboard(key);
    expect(screen.getByRole("button", { name: "Grid" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(action).toHaveBeenCalledOnce();
  },
);
test("disabled actions cannot run", async () => {
  const action = vi.fn();
  render(
    <Toolbar aria-label="File">
      <ToolbarButton disabled onClick={action}>
        Delete
      </ToolbarButton>
    </Toolbar>,
  );
  await userEvent.setup().click(screen.getByRole("button", { name: "Delete" }));
  expect(action).not.toHaveBeenCalled();
});
