import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vite-plus/test";
import { Button, Tooltip } from "../../index";

test("keyboard focus describes the trigger and Escape dismisses the hint without moving focus", async () => {
  const user = userEvent.setup();
  const save = vi.fn();
  render(
    <Tooltip content="Save to this device">
      <Button onClick={save}>Download</Button>
    </Tooltip>,
  );
  const trigger = screen.getByRole("button", { name: "Download" });
  await user.tab();
  const hint = await screen.findByRole("tooltip");
  expect(hint).toHaveTextContent("Save to this device");
  expect(trigger).toHaveAccessibleDescription("Save to this device");
  await user.keyboard("{Escape}");
  await waitFor(() => expect(hint).not.toBeVisible());
  expect(trigger).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(save).toHaveBeenCalledOnce();
});

test("hovering a trigger shows its hint", async () => {
  const user = userEvent.setup();
  render(
    <Tooltip content="View build logs" delay={0}>
      <Button>Logs</Button>
    </Tooltip>,
  );
  await user.hover(screen.getByRole("button", { name: "Logs" }));
  expect(await screen.findByRole("tooltip")).toHaveTextContent("View build logs");
});

test("a tooltip supplements the trigger's existing description", async () => {
  const user = userEvent.setup();
  render(
    <>
      <p id="format">CSV only.</p>
      <Tooltip content="Includes visible rows.">
        <Button aria-describedby="format">Export</Button>
      </Tooltip>
    </>,
  );
  await user.tab();
  await screen.findByRole("tooltip");
  expect(screen.getByRole("button", { name: "Export" })).toHaveAccessibleDescription(
    "CSV only. Includes visible rows.",
  );
});
