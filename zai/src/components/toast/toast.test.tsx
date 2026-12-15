import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vite-plus/test";
import { ToastProvider, useToastManager, Button } from "../../index";

function Archive({ undo }: { undo: () => void }) {
  const { add } = useToastManager();
  return (
    <Button
      onClick={() =>
        add({
          title: "Project archived",
          description: "Atlas moved to the archive.",
          actionProps: { children: "Undo", onClick: undo },
        })
      }
    >
      Archive
    </Button>
  );
}

test("a notification leaves focus in place and offers an action that closes it", async () => {
  const user = userEvent.setup();
  const undo = vi.fn();
  render(
    <ToastProvider timeout={0}>
      <Archive undo={undo} />
    </ToastProvider>,
  );
  const trigger = screen.getByRole("button", { name: "Archive" });
  await user.click(trigger);
  const toast = await screen.findByRole("dialog", { name: "Project archived" });
  expect(trigger).toHaveFocus();
  expect(toast).toHaveAccessibleDescription("Atlas moved to the archive.");
  await user.click(within(toast).getByRole("button", { name: "Undo" }));
  expect(undo).toHaveBeenCalledOnce();
  await waitFor(() => expect(toast).not.toBeInTheDocument());
});

test("F6 and Tab reach a notification, Escape dismisses it and restores focus", async () => {
  const user = userEvent.setup();
  render(
    <ToastProvider timeout={0}>
      <Archive undo={() => {}} />
    </ToastProvider>,
  );
  const trigger = screen.getByRole("button", { name: "Archive" });
  await user.click(trigger);
  const toast = await screen.findByRole("dialog", { name: "Project archived" });
  await user.keyboard("{F6}");
  expect(screen.getByRole("region", { name: "Notifications" })).toHaveFocus();
  await user.tab();
  expect(toast).toHaveFocus();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(toast).not.toBeInTheDocument());
  await waitFor(() => expect(trigger).toHaveFocus());
});
