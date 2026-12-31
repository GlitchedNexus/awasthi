import { fr } from "react-day-picker/locale";
import { render, screen, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vite-plus/test";
import userEvent from "@testing-library/user-event";
import { DateRangePicker } from "../../index";
test("applies both dates, discards edits on Escape and restores focus", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(
    <DateRangePicker label="Period" defaultMonth={new Date(2026, 9, 1)} onValueChange={change} />,
  );
  const trigger = screen.getByRole("button", { name: /Period/ });
  await user.click(trigger);
  await user.click(await screen.findByRole("button", { name: /October 1,/ }));
  expect(screen.getByRole("button", { name: "Apply" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: /October 5,/ }));
  await user.click(screen.getByRole("button", { name: "Apply" }));
  expect(change).toHaveBeenCalledWith({ from: new Date(2026, 9, 1), to: new Date(2026, 9, 5) });
  await user.click(trigger);
  await user.click(await screen.findByRole("button", { name: /October 8,/ }));
  await user.keyboard("{Escape}");
  await waitFor(() => expect(trigger).toHaveFocus());
  expect(change).toHaveBeenCalledOnce();
});
test("a blocked day interrupts the draft range", async () => {
  const user = userEvent.setup();
  render(
    <DateRangePicker
      label="Dates"
      defaultMonth={new Date(2026, 9, 1)}
      disabledDays={new Date(2026, 9, 4)}
    />,
  );
  await user.click(screen.getByRole("button", { name: /Dates/ }));
  await user.click(await screen.findByRole("button", { name: /October 1,/ }));
  expect(screen.getByRole("button", { name: /October 4,/ })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: /October 5,/ }));
  expect(screen.getByRole("button", { name: "Apply" })).toBeDisabled();
});

test("localizes the calendar and portaled actions", async () => {
  const user = userEvent.setup();
  render(
    <DateRangePicker
      label="Période"
      locale={fr}
      defaultMonth={new Date(2026, 9, 1)}
      labels={{ placeholder: "Dates", apply: "Appliquer", cancel: "Annuler" }}
    />,
  );
  await user.click(screen.getByRole("button", { name: /Période Dates/ }));
  expect(await screen.findByText(/octobre 2026/i)).toBeVisible();
  expect(screen.getByRole("button", { name: "Appliquer" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Annuler" }));
});

test("disabled trigger props prevent opening the picker", async () => {
  const user = userEvent.setup();
  render(<DateRangePicker label="Report" triggerProps={{ disabled: true }} />);
  const trigger = screen.getByRole("button", { name: /Report/ });
  expect(trigger).toBeDisabled();
  await user.click(trigger);
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("rechecks draft availability and closes when disabled during selection", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  const period = { from: new Date(2026, 9, 1), to: new Date(2026, 9, 5) };
  const picker = (blocked: boolean, disabled = false) => (
    <DateRangePicker
      label="Report"
      value={period}
      disabledDays={blocked ? new Date(2026, 9, 3) : undefined}
      disabled={disabled}
      onValueChange={change}
    />
  );
  const { rerender } = render(picker(false));
  const trigger = screen.getByRole("button", { name: /Report/ });
  await user.click(trigger);
  const apply = await screen.findByRole("button", { name: "Apply" });
  expect(apply).toBeEnabled();
  rerender(picker(true));
  expect(apply).toBeDisabled();
  await user.click(apply);
  expect(change).not.toHaveBeenCalled();
  rerender(picker(false, true));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  rerender(picker(false));
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("cancel discards edits and controlled clear waits for the parent", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  const props = { label: "Report", onValueChange: change };
  const { rerender } = render(
    <DateRangePicker {...props} value={{ from: new Date(2026, 9, 1), to: new Date(2026, 9, 5) }} />,
  );
  const trigger = screen.getByRole("button", { name: /Report/ });
  const committed = trigger.textContent;
  await user.click(trigger);
  await user.click(await screen.findByRole("button", { name: /October 8,/ }));
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  await waitFor(() => expect(trigger).toHaveFocus());
  expect(change).not.toHaveBeenCalled();
  await user.click(trigger);
  expect(await screen.findByRole("button", { name: "Apply" })).toBeEnabled();
  await user.click(screen.getByRole("button", { name: "Clear" }));
  expect(change).toHaveBeenCalledWith(null);
  expect(trigger.textContent).toBe(committed);
  rerender(<DateRangePicker {...props} value={null} />);
  expect(trigger).toHaveTextContent("Select dates");
});
