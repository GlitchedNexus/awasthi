import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { FieldDescription, FieldError, FieldLabel, FieldRoot, Input } from "../../index";

test("field associates the input with its label, hint, and visible validation error", () => {
  render(
    <FieldRoot invalid>
      <FieldLabel>Email address</FieldLabel>
      <Input type="email" defaultValue="invalid" />
      <FieldDescription>Use your work email.</FieldDescription>
      <FieldError match>Enter a valid email address.</FieldError>
    </FieldRoot>,
  );

  const input = screen.getByRole("textbox", { name: "Email address" });
  expect(input).toBeInvalid();
  expect(input).toHaveAccessibleDescription(/Use your work email/);
  expect(input).toHaveAccessibleDescription(/Enter a valid email address/);
});
