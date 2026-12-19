import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vite-plus/test";
import { Button } from "../../index";

test("button can be reached and activated from the keyboard", async () => {
  const user = userEvent.setup();
  const onClick = vi.fn();
  render(<Button onClick={onClick}>Save</Button>);

  await user.tab();
  expect(screen.getByRole("button", { name: "Save" })).toHaveFocus();
  await user.keyboard("{Enter}");

  expect(onClick).toHaveBeenCalledOnce();
});

test("a disabled button skips keyboard focus and cannot be activated", async () => {
  const user = userEvent.setup();
  const onClick = vi.fn();
  render(
    <>
      <Button disabled onClick={onClick}>
        Save
      </Button>
      <Button variant="secondary">Back</Button>
    </>,
  );

  await user.tab();
  expect(screen.getByRole("button", { name: "Back" })).toHaveFocus();
  await user.click(screen.getByRole("button", { name: "Save" }));

  expect(onClick).not.toHaveBeenCalled();
});
