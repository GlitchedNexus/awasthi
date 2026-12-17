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
