import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vite-plus/test";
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

test("disabling the field conceals a revealed value and disables its toggle", async () => {
  const user = userEvent.setup();
  const field = (disabled: boolean) => (
    <FieldRoot disabled={disabled}>
      <FieldLabel>Password</FieldLabel>
      <PasswordInput defaultValue="sample" />
    </FieldRoot>
  );
  const { rerender } = render(field(false));
  await user.click(screen.getByRole("button", { name: "Show password" }));
  rerender(field(true));
  expect(screen.getByLabelText("Password")).toBeDisabled();
  expect(screen.getByRole("button")).toBeDisabled();
  expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
  rerender(field(false));
  expect(screen.getByRole("button", { name: "Show password" })).toBeEnabled();
});

test("a translated visibility toggle keeps new-password autofill and never submits", async () => {
  const user = userEvent.setup();
  const submit = vi.fn();
  render(
    <form
      aria-label="Registration"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <FieldRoot invalid>
        <FieldLabel>Secret</FieldLabel>
        <PasswordInput
          name="secret"
          autoComplete="new-password"
          showLabel="Reveal"
          hideLabel="Conceal"
        />
      </FieldRoot>
    </form>,
  );
  const input = screen.getByLabelText("Secret");
  expect(input).toBeInvalid();
  await user.type(input, "sample");
  await user.tab();
  expect(screen.getByRole("button", { name: "Reveal" })).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(screen.getByRole("button", { name: "Conceal" })).toHaveFocus();
  expect(submit).not.toHaveBeenCalled();
  expect(input).toHaveAttribute("autocomplete", "new-password");
  expect(new FormData(screen.getByRole<HTMLFormElement>("form")).get("secret")).toBe("sample");
});
