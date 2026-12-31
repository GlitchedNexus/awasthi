import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vite-plus/test";
import userEvent from "@testing-library/user-event";
import { Calendar } from "../../index";
test("calendar skips disabled dates when moving by keyboard", async () => {
  const user = userEvent.setup();
  const select = vi.fn();
  render(
    <Calendar
      mode="single"
      defaultMonth={new Date(2026, 9, 1)}
      disabled={new Date(2026, 9, 2)}
      onSelect={select}
    />,
  );
  const start = screen.getByRole("button", { name: /October 1,/ });
  start.focus();
  await user.keyboard("{ArrowRight}{Enter}");
  expect(select.mock.calls[0]?.[0]).toEqual(new Date(2026, 9, 3));
});

test("navigates across leap day and the month boundary using local dates", async () => {
  const user = userEvent.setup();
  const select = vi.fn();
  render(
    <Calendar
      mode="single"
      aria-label="Delivery day"
      defaultMonth={new Date(2028, 1, 1)}
      onSelect={select}
    />,
  );
  screen.getByRole("button", { name: /February 28,/ }).focus();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByRole("button", { name: /February 29,/ })).toHaveFocus();
  await user.keyboard("{ArrowRight}{Enter}");
  expect(select.mock.calls[0]?.[0]).toEqual(new Date(2028, 2, 1));
});

test("multiple selection preserves the existing dates and custom day labels", async () => {
  const user = userEvent.setup();
  const select = vi.fn();
  const first = new Date(2026, 9, 1);
  render(
    <Calendar
      mode="multiple"
      aria-label="Office days"
      defaultMonth={first}
      selected={[first]}
      onSelect={select}
      labels={{ labelDayButton: (day) => "Office day " + day.getDate() }}
    />,
  );
  await user.click(screen.getByRole("button", { name: "Office day 3" }));
  expect(select.mock.calls[0]?.[0]).toEqual([first, new Date(2026, 9, 3)]);
});
