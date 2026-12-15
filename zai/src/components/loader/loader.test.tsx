import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { Loader } from "../../index";

test("loader supplies a default status name", () => {
  render(<Loader />);
  expect(screen.getByRole("status", { name: "Loading" })).toBeVisible();
});

test("the dot animation stays separate from the task name", () => {
  render(<Loader label="Saving profile" />);
  const status = screen.getByRole("status", { name: "Saving profile" });
  expect(status.firstElementChild).toHaveAttribute("aria-hidden", "true");
  expect(status.firstElementChild).toHaveClass("zai-loader-dots");
});
