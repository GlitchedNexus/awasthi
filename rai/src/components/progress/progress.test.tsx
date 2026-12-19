import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { Progress } from "../../index";

test("a task reports its fraction of a custom range and completion", () => {
  const { rerender } = render(<Progress label="Exporting files" value={3} max={4} locale="en" />);
  const bar = screen.getByRole("progressbar", { name: "Exporting files" });
  expect(bar).toHaveAttribute("aria-valuenow", "3");
  expect(bar).toHaveAttribute("aria-valuemax", "4");
  expect(bar).toHaveAttribute("aria-valuetext", "75%");
  expect(screen.getByText("75%")).toBeVisible();
  rerender(<Progress label="Exporting files" value={4} max={4} locale="en" />);
  expect(bar).toHaveAttribute("data-complete");
  expect(screen.getByText("100%")).toBeVisible();
});

test("an unknown amount of work does not announce a fabricated percentage", () => {
  render(<Progress label="Finding files" value={null} />);
  const bar = screen.getByRole("progressbar", { name: "Finding files" });
  expect(bar).not.toHaveAttribute("aria-valuenow");
  expect(bar).toHaveAttribute("data-indeterminate");
  expect(bar).not.toHaveTextContent("%");
});
