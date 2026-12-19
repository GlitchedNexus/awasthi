import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import userEvent from "@testing-library/user-event";
import { PasswordInput, FieldRoot, FieldLabel } from "../../index";
test("reveals and hides text while preserving the value", async () => {
  const user = userEvent.setup();
  render(
    <FieldRoot>
      <FieldLabel>Password</FieldLabel>
      <PasswordInput />
    </FieldRoot>,
  );
  const input = screen.getByLabelText("Password");
  await user.type(input, "example");
  expect(input).toHaveAttribute("type", "password");
  await user.click(screen.getByRole("button", { name: "Show password" }));
  expect(input).toHaveAttribute("type", "text");
  await user.click(screen.getByRole("button", { name: "Hide password" }));
  expect(input).toHaveAttribute("type", "password");
  expect(input).toHaveValue("example");
});
test("disabled fields cannot reveal a password", async () => {
  render(<PasswordInput aria-label="Password" disabled />);
  const reveal = screen.getByRole("button", { name: "Show password" });
  expect(reveal).toBeDisabled();
  await userEvent.setup().click(reveal);
  expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
});
