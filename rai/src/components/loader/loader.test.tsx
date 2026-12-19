import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { Loader } from "../../index";

test("loader supplies a default status name", () => {
  render(<Loader />);
  expect(screen.getByRole("status", { name: "Loading" })).toBeVisible();
});

test("a custom label names the status and the dot animation stays hidden", () => {
  render(<Loader label="Loading applications" />);
  const status = screen.getByRole("status", { name: "Loading applications" });
  expect(status.firstElementChild).toHaveAttribute("aria-hidden", "true");
  expect(status.firstElementChild).toHaveClass("rai-loader-dots");
});
