import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { expect, test, vi } from "vite-plus/test";
import { FieldLabel, FieldRoot, Input } from "../../index";

test("an input takes its name from the field label and reports typed values", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  const ref = createRef<HTMLInputElement>();
  render(
    <FieldRoot>
      <FieldLabel>Application code</FieldLabel>
      <Input ref={ref} className="code" onValueChange={change} />
    </FieldRoot>,
  );
  const input = screen.getByRole("textbox", { name: "Application code" });
  expect(ref.current).toBe(input);
  expect(input).toHaveClass("rai-input", "code");
  await user.type(input, "ledger");
  expect(input).toHaveValue("ledger");
  expect(change).toHaveBeenLastCalledWith("ledger", expect.anything());
});

test("a disabled input cannot be focused or edited", async () => {
  const user = userEvent.setup();
  render(<Input aria-label="Application code" disabled defaultValue="ledger" />);
  const input = screen.getByRole("textbox", { name: "Application code" });
  expect(input).toBeDisabled();
  await user.tab();
  expect(input).not.toHaveFocus();
  await user.type(input, "x");
  expect(input).toHaveValue("ledger");
});
