import { PauseIcon } from "lucide-react";
import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { Badge } from "../../index";

test("a badge keeps its status readable as the tone changes", () => {
  const ref = createRef<HTMLSpanElement>();
  const { rerender } = render(
    <Badge ref={ref} className="build">
      Queued
    </Badge>,
  );
  expect(screen.getByText("Queued")).toHaveAttribute("data-tone", "neutral");
  expect(ref.current).toHaveClass("build", "rai-badge");
  rerender(<Badge tone="danger">Build failed</Badge>);
  expect(screen.getByText("Build failed")).toHaveAttribute("data-tone", "danger");
  rerender(<Badge tone="warning">Changes requested</Badge>);
  expect(screen.getByText("Changes requested")).toHaveAttribute("data-tone", "warning");
});

test("an icon sits before the text and is hidden from assistive technology", () => {
  const { container } = render(
    <Badge tone="warning" icon={PauseIcon}>
      Paused
    </Badge>,
  );
  const badge = screen.getByText("Paused");
  expect(badge).toHaveTextContent(/^Paused$/);
  expect(badge.firstElementChild?.tagName.toLowerCase()).toBe("svg");
  expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
});
