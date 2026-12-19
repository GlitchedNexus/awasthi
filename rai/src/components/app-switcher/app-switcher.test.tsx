import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vite-plus/test";
import { AppSwitcher } from "../../index";
test("marks the current app and restores focus after keyboard selection", async () => {
  const user = userEvent.setup(),
    change = vi.fn();
  render(
    <AppSwitcher
      apps={[
        { id: "a", label: "Studio" },
        { id: "b", label: "Library" },
      ]}
      value="a"
      onValueChange={change}
    />,
  );
  const trigger = screen.getByRole("button", { name: /Switch app.*Studio/ });
  await user.tab();
  await user.keyboard("{ArrowDown}");
  expect(await screen.findByRole("menuitem", { name: "Studio" })).toHaveAttribute(
    "aria-current",
    "true",
  );
  await user.keyboard("{End}{Enter}");
  expect(change).toHaveBeenCalledWith("b");
  await waitFor(() => expect(trigger).toHaveFocus());
});
