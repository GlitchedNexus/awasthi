import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vite-plus/test";
import {
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogRoot,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  ConfirmDialog,
} from "../../index";

test("an alert dialog is named, described, and returns focus to its trigger", async () => {
  const user = userEvent.setup();
  render(
    <AlertDialogRoot>
      <AlertDialogTrigger render={<Button variant="danger" />}>Discard draft</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>Discard this draft?</AlertDialogTitle>
        <AlertDialogDescription>Your unsaved answers will be lost.</AlertDialogDescription>
        <AlertDialogClose render={<Button variant="secondary" />}>Keep editing</AlertDialogClose>
      </AlertDialogContent>
    </AlertDialogRoot>,
  );
  const trigger = screen.getByRole("button", { name: "Discard draft" });
  await user.click(trigger);
  const dialog = await screen.findByRole("alertdialog", { name: "Discard this draft?" });
  expect(dialog).toHaveAccessibleDescription("Your unsaved answers will be lost.");
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  await waitFor(() => expect(trigger).toHaveFocus());
});

test("a plain confirmation focuses Cancel first, and confirming runs once and closes", async () => {
  const user = userEvent.setup();
  const confirm = vi.fn();
  render(
    <ConfirmDialog
      trigger={<Button variant="danger">Suspend</Button>}
      title="Suspend Payments gateway?"
      description="Deployments stop until the application is reinstated."
      confirmLabel="Suspend application"
      onConfirm={confirm}
    />,
  );
  const trigger = screen.getByRole("button", { name: "Suspend" });
  await user.click(trigger);
  await screen.findByRole("alertdialog", { name: "Suspend Payments gateway?" });
  await waitFor(() => expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus());
  await user.click(screen.getByRole("button", { name: "Suspend application" }));
  expect(confirm).toHaveBeenCalledExactlyOnceWith({ reason: "" });
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  await waitFor(() => expect(trigger).toHaveFocus());
});

test("a required reason and typed confirmation block submission until they are valid", async () => {
  const user = userEvent.setup();
  const confirm = vi.fn();
  render(
    <ConfirmDialog
      trigger={<Button variant="danger">Reject</Button>}
      title="Reject payments-gateway?"
      confirmLabel="Reject application"
      reason={{ label: "Reason for rejection", required: true }}
      confirmationText="payments-gateway"
      onConfirm={confirm}
    />,
  );
  await user.click(screen.getByRole("button", { name: "Reject" }));
  const reason = await screen.findByRole("textbox", { name: "Reason for rejection" });
  await waitFor(() => expect(reason).toHaveFocus());
  const phrase = screen.getByRole("textbox", { name: "Type payments-gateway to confirm" });

  await user.click(screen.getByRole("button", { name: "Reject application" }));
  expect(confirm).not.toHaveBeenCalled();
  expect(reason).toBeInvalid();
  expect(reason).toHaveAccessibleDescription("Enter a reason.");
  expect(phrase).toBeInvalid();
  expect(phrase).toHaveAccessibleDescription("Type payments-gateway exactly to continue.");

  await user.type(reason, "  Missing a data retention policy.  ");
  await user.type(phrase, "payments-gateway{Enter}");
  expect(confirm).toHaveBeenCalledExactlyOnceWith({ reason: "Missing a data retention policy." });
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
});

test("a failed action keeps the dialog open, shows an error, and allows a retry", async () => {
  const user = userEvent.setup();
  let rejectRequest: (error: Error) => void = () => {};
  const confirm = vi
    .fn<() => Promise<void>>()
    .mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          rejectRequest = reject;
        }),
    )
    .mockResolvedValueOnce(undefined);
  render(
    <ConfirmDialog
      defaultOpen
      title="Decommission Ledger?"
      confirmLabel="Decommission"
      errorMessage="Ledger could not be decommissioned."
      onConfirm={confirm}
    />,
  );
  const submit = await screen.findByRole("button", { name: "Decommission" });
  await user.click(submit);
  expect(submit).toHaveAttribute("aria-busy", "true");
  await user.keyboard("{Escape}");
  expect(screen.getByRole("alertdialog")).toBeInTheDocument();

  rejectRequest(new Error("503"));
  expect(await screen.findByRole("alert")).toHaveTextContent("Ledger could not be decommissioned.");
  expect(submit).not.toHaveAttribute("aria-busy");

  await user.click(submit);
  expect(confirm).toHaveBeenCalledTimes(2);
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
});
