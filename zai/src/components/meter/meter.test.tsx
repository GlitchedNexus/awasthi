import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { Meter } from "../../index";

test("a meter names its measurement and reports its value", () => {
  render(<Meter label="Storage used" value={42} warningAt={80} criticalAt={95} locale="en" />);
  const meter = screen.getByRole("meter", { name: "Storage used" });
  expect(meter).toHaveAttribute("aria-valuenow", "42");
  expect(meter).toHaveAttribute("aria-valuetext", "42%");
  expect(screen.queryByText("Near limit")).not.toBeInTheDocument();
});

test("crossing a threshold shows the status in words and announces it", () => {
  const { rerender } = render(
    <Meter label="Build minutes" value={86} warningAt={80} criticalAt={95} locale="en" />,
  );
  expect(screen.getByText("Near limit")).toBeVisible();
  expect(screen.getByRole("meter", { name: "Build minutes" })).toHaveAttribute(
    "aria-valuetext",
    "86%, Near limit",
  );

  rerender(
    <Meter
      label="Build minutes"
      value={97}
      warningAt={80}
      criticalAt={95}
      locale="en"
      statusLabels={{ critical: "Over quota" }}
    />,
  );
  expect(screen.getByText("Over quota")).toBeVisible();
  expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", "97%, Over quota");
});
