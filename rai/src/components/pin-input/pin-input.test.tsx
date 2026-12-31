import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import userEvent from "@testing-library/user-event";
import { PinInput, FieldRoot, FieldLabel } from "../../index";
test("accepts a pasted code and submits leading zeroes", async () => {
  const user = userEvent.setup();
  render(
    <form aria-label="Access">
      <FieldRoot>
        <FieldLabel>Code</FieldLabel>
        <PinInput name="code" length={4} />
      </FieldRoot>
    </form>,
  );
  await user.tab();
  await user.paste("0123");
  expect(new FormData(screen.getByRole<HTMLFormElement>("form")).get("code")).toBe("0123");
});
test("invalid codes expose field validation on the input slots", () => {
  render(
    <FieldRoot invalid>
      <FieldLabel>Code</FieldLabel>
      <PinInput length={4} />
    </FieldRoot>,
  );
  const slots = screen.getAllByRole("textbox");
  expect(slots).toHaveLength(4);
  for (const slot of slots) expect(slot).toBeInvalid();
});

test("offers numeric one-time-code autofill on the first of six slots", async () => {
  const user = userEvent.setup();
  render(
    <FieldRoot>
      <FieldLabel>Code</FieldLabel>
      <PinInput />
    </FieldRoot>,
  );
  const slots = screen.getAllByRole<HTMLInputElement>("textbox");
  expect(slots).toHaveLength(6);
  const first = slots[0];
  expect(first).toHaveAccessibleName("Code");
  expect(first).toHaveAttribute("autocomplete", "one-time-code");
  expect(first).toHaveAttribute("inputmode", "numeric");
  for (const slot of slots.slice(1)) expect(slot).toHaveAttribute("autocomplete", "off");
  await user.tab();
  await user.paste("0a1 23-4567");
  expect(slots.map((slot) => slot.value).join("")).toBe("012345");
});

test("requires a complete code and omits disabled codes from submission", async () => {
  const user = userEvent.setup();
  const field = (disabled: boolean) => (
    <form aria-label="Access">
      <FieldRoot disabled={disabled}>
        <FieldLabel>Code</FieldLabel>
        <PinInput length={4} name="otp" required />
      </FieldRoot>
    </form>
  );
  const { rerender } = render(field(false));
  const form = screen.getByRole<HTMLFormElement>("form");
  await user.tab();
  await user.keyboard("012");
  expect(form.checkValidity()).toBe(false);
  await user.keyboard("3");
  expect(form.checkValidity()).toBe(true);
  expect(new FormData(form).get("otp")).toBe("0123");
  rerender(field(true));
  for (const slot of screen.getAllByRole("textbox")) expect(slot).toBeDisabled();
  expect(new FormData(form).has("otp")).toBe(false);
});

test("masked read-only codes retain their value and autofill override", async () => {
  const user = userEvent.setup();
  render(
    <form aria-label="Access">
      <FieldRoot>
        <FieldLabel>Code</FieldLabel>
        <PinInput name="otp" length={4} mask readOnly defaultValue="0123" autoComplete="off" />
      </FieldRoot>
    </form>,
  );
  const slots = screen
    .getByRole("group", { name: "Code" })
    .querySelectorAll('input[type="password"]');
  expect(slots).toHaveLength(4);
  for (const slot of slots) {
    expect(slot).toHaveAttribute("readonly");
    expect(slot).toHaveAttribute("autocomplete", "off");
  }
  await user.tab();
  await user.keyboard("{Backspace}9");
  expect(new FormData(screen.getByRole<HTMLFormElement>("form")).get("otp")).toBe("0123");
});
