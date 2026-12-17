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
