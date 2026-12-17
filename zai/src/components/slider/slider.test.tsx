import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import userEvent from "@testing-library/user-event";
import { Slider } from "../../index";
test("keyboard changes the slider by its step and submits the value", async () => {
  const user = userEvent.setup();
  render(
    <form aria-label="Appearance">
      <Slider label="Opacity" name="opacity" step={5} defaultValue={50} />
    </form>,
  );
  const input = screen.getByRole("slider", { name: "Opacity" });
  await user.tab();
  expect(input).toHaveFocus();
  await user.keyboard("{ArrowRight}");
  expect(input).toHaveAttribute("aria-valuenow", "55");
  expect(new FormData(screen.getByRole<HTMLFormElement>("form")).get("opacity")).toBe("55");
});
test("a range has individually named handles and respects the minimum gap", async () => {
  const user = userEvent.setup();
  render(
    <Slider
      label="Size"
      defaultValue={[10, 12]}
      minStepsBetweenValues={1}
      thumbCollisionBehavior="none"
    />,
  );
  await user.tab();
  await user.keyboard("{ArrowRight}{ArrowRight}");
  expect(screen.getByRole("slider", { name: "Size minimum" })).toHaveAttribute(
    "aria-valuenow",
    "11",
  );
  expect(screen.getByRole("slider", { name: "Size maximum" })).toHaveAttribute(
    "aria-valuenow",
    "12",
  );
});
test("a disabled slider is not tabbable", () => {
  render(<Slider label="Zoom" disabled defaultValue={20} />);
  expect(screen.getByRole("slider", { name: "Zoom" })).toBeDisabled();
});
