import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import userEvent from "@testing-library/user-event";
import { NumberInput, FieldRoot, FieldLabel, FieldDescription, FieldError } from "../../index";
test("step buttons and arrow keys respect the bounds and submit the number", async () => {
  const user = userEvent.setup();
  render(
    <form aria-label="Export">
      <FieldRoot>
        <FieldLabel>Copies</FieldLabel>
        <NumberInput name="copies" min={1} max={3} defaultValue={2} />
        <FieldDescription>Up to three</FieldDescription>
      </FieldRoot>
    </form>,
  );
  const input = screen.getByRole("textbox", { name: "Copies" });
  expect(input).toHaveAccessibleDescription("Up to three");
  await user.click(screen.getByRole("button", { name: "Increase" }));
  expect(input).toHaveValue("3");
  await user.click(input);
  await user.keyboard("{ArrowUp}");
  expect(input).toHaveValue("3");
  await user.keyboard("{ArrowDown}");
  await user.click(screen.getByRole("button", { name: "Decrease" }));
  expect(new FormData(screen.getByRole<HTMLFormElement>("form")).get("copies")).toBe("1");
});
test("invalid and disabled number fields expose their state", () => {
  render(
    <>
      <FieldRoot invalid>
        <FieldLabel>Copies</FieldLabel>
        <NumberInput />
        <FieldError match>Choose a quantity</FieldError>
      </FieldRoot>
      <NumberInput aria-label="Scale" disabled />
    </>,
  );
  const input = screen.getByRole("textbox", { name: "Copies" });
  expect(input).toBeInvalid();
  expect(input).toHaveAccessibleDescription("Choose a quantity");
  expect(screen.getByRole("textbox", { name: "Scale" })).toBeDisabled();
});
