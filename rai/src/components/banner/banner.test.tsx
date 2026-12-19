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
