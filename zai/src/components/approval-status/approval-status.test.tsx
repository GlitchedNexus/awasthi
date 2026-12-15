import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { ApprovalStatus, type ApprovalStatusValue } from "../../index";

const expected: [ApprovalStatusValue, string, string][] = [
  ["draft", "Draft", "neutral"],
  ["submitted", "Submitted", "info"],
  ["changes_requested", "Changes requested", "warning"],
  ["approved", "Approved", "success"],
  ["rejected", "Rejected", "danger"],
  ["suspended", "Suspended", "warning"],
  ["decommissioned", "Decommissioned", "neutral"],
];

test.each(expected)(
  "%s reads as %s with a %s tone and a decorative icon",
  (status, label, tone) => {
    const { container } = render(<ApprovalStatus status={status} />);
    const badge = screen.getByText(label);
    expect(badge).toHaveAttribute("data-tone", tone);
    expect(badge).toHaveAttribute("data-status", status);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  },
);

test("a custom label replaces the default text", () => {
  render(<ApprovalStatus status="approved">Approuvée</ApprovalStatus>);
  expect(screen.getByText("Approuvée")).toHaveAttribute("data-tone", "success");
  expect(screen.queryByText("Approved")).toBeNull();
});
