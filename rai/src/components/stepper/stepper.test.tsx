import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vite-plus/test";
import userEvent from "@testing-library/user-event";
import { Stepper } from "../../index";
test("only completed steps allow navigation", async () => {
  const back = vi.fn();
  render(<Stepper steps={["Name", "Preferences", "Review"]} current={1} onStepChange={back} />);
  expect(screen.getByRole("listitem", { current: "step" })).toHaveTextContent("Preferences");
  await userEvent.setup().click(screen.getByRole("button", { name: "Name" }));
  expect(back).toHaveBeenCalledWith(0);
  expect(screen.getAllByRole("button")).toHaveLength(1);
});

test("a read-only sequence becomes keyboard navigable only for completed steps", async () => {
  const steps = ["Workspace", "Channels", "Review"];
  const back = vi.fn();
  const user = userEvent.setup();
  const { rerender } = render(<Stepper steps={steps} current={2} orientation="vertical" />);
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
  rerender(<Stepper steps={steps} current={2} orientation="vertical" onStepChange={back} />);
  await user.tab();
  await user.tab();
  expect(screen.getByRole("button", { name: "Channels" })).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(back).toHaveBeenCalledWith(1);
  rerender(<Stepper steps={steps} current={0} onStepChange={back} />);
  expect(screen.getByRole("listitem", { current: "step" })).toHaveTextContent("Workspace");
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});
