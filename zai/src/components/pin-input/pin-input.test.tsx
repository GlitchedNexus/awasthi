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
