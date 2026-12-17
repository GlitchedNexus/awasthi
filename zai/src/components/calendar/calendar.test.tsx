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
