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

test("disables an empty switcher and ignores unavailable and current apps", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  const { rerender } = render(<AppSwitcher apps={[]} value="" onValueChange={change} />);
  expect(screen.getByRole("button", { name: "Switch app" })).toBeDisabled();
  rerender(
    <AppSwitcher
      apps={[
        { id: "a", label: "Studio" },
        { id: "b", label: "Billing", disabled: true },
      ]}
      value="a"
      label="Apps"
      onValueChange={change}
    />,
  );
  await user.click(screen.getByRole("button", { name: "Apps, Studio" }));
  await user.click(await screen.findByRole("menuitem", { name: "Billing" }));
  await user.click(screen.getByRole("menuitem", { name: "Studio" }));
  expect(change).not.toHaveBeenCalled();
});
