import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import userEvent from "@testing-library/user-event";
import { Banner } from "../../index";
import { vi } from "vite-plus/test";
test("announces urgent messages and delegates dismissal", async () => {
  const close = vi.fn();
  render(
    <Banner tone="danger" onDismiss={close}>
      Offline
    </Banner>,
  );
  expect(screen.getByRole("alert")).toHaveTextContent("Offline");
  await userEvent.setup().click(screen.getByRole("button", { name: "Dismiss announcement" }));
  expect(close).toHaveBeenCalledOnce();
});

test("the action and keyboard dismissal are independent inside a form", async () => {
  const user = userEvent.setup();
  const action = vi.fn();
  const close = vi.fn();
  const submit = vi.fn((event: React.FormEvent) => event.preventDefault());
  render(
    <form onSubmit={submit}>
      <Banner
        action={
          <button type="button" onClick={action}>
            Retry
          </button>
        }
        dismissLabel="Hide notice"
        onDismiss={close}
      >
        Waiting
      </Banner>
    </form>,
  );
  expect(screen.getByRole("status")).toHaveTextContent("Waiting");
  await user.click(screen.getByRole("button", { name: "Retry" }));
  expect(action).toHaveBeenCalledOnce();
  expect(close).not.toHaveBeenCalled();
  await user.tab();
  expect(screen.getByRole("button", { name: "Hide notice" })).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(close).toHaveBeenCalledOnce();
  expect(submit).not.toHaveBeenCalled();
});
