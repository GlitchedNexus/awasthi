import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vite-plus/test";
import { CopyButton } from "../../index";

test("keyboard activation copies the exact text and announces success without submitting a form", async () => {
  const user = userEvent.setup();
  const submit = vi.fn();
  render(
    <form onSubmit={submit}>
      <CopyButton label="Copy ID" text="PRJ-042" />
    </form>,
  );
  const button = screen.getByRole("button", { name: "Copy ID" });
  await user.tab();
  await user.keyboard("{Enter}");
  expect(await navigator.clipboard.readText()).toBe("PRJ-042");
  expect(screen.getByRole("status")).toHaveTextContent("Copied");
  expect(button).toHaveFocus();
  expect(submit).not.toHaveBeenCalled();
});

test("a rejected write reports failure and allows retry", async () => {
  const user = userEvent.setup();
  const write = vi
    .spyOn(navigator.clipboard, "writeText")
    .mockRejectedValueOnce(new Error("Denied"));
  render(<CopyButton text="report.csv" />);
  const button = screen.getByRole("button", { name: "Copy" });
  await user.click(button);
  expect(screen.getByRole("status")).toHaveTextContent("Copy failed");
  await user.click(button);
  expect(screen.getByRole("status")).toHaveTextContent("Copied");
  write.mockRestore();
});

test("a disabled button never writes to the clipboard", async () => {
  const user = userEvent.setup();
  const write = vi.spyOn(navigator.clipboard, "writeText");
  render(<CopyButton text="report.csv" disabled />);
  await user.click(screen.getByRole("button", { name: "Copy" }));
  expect(write).not.toHaveBeenCalled();
  write.mockRestore();
});

test("copy feedback follows the value when a row is reused", async () => {
  const user = userEvent.setup();
  const { rerender } = render(<CopyButton text="Atlas" />);
  await user.click(screen.getByRole("button", { name: "Copy" }));
  expect(screen.getByRole("status")).toHaveTextContent("Copied");
  rerender(<CopyButton text="Signal" />);
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
  await user.click(screen.getByRole("button", { name: "Copy" }));
  expect(await navigator.clipboard.readText()).toBe("Signal");
});
