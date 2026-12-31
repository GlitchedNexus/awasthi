import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import userEvent from "@testing-library/user-event";
import { CodeBlock } from "../../index";
test("copies unmodified content and never interprets markup", async () => {
  const user = userEvent.setup();
  const code = '{"key":"<b>name</b>","value":3}';
  render(<CodeBlock code={code} language="json" label="Config" />);
  expect(screen.getByRole("code")).toHaveTextContent(code);
  await user.click(screen.getByRole("button", { name: "Copy" }));
  expect(await navigator.clipboard.readText()).toBe(code);
});

test("preserves whitespace and supports a custom or hidden copy action", () => {
  const code = '  "escaped": "a\\\\b"\n  true null -1.2e3\n';
  const { rerender } = render(
    <CodeBlock label="Config" language="json" code={code} copyLabel="Copy settings" />,
  );
  expect(screen.getByRole("code").textContent).toBe(code);
  expect(screen.getByRole("button", { name: "Copy settings" })).toBeVisible();
  rerender(<CodeBlock label="Config" code={code} hideCopy />);
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.getByRole("code").textContent).toBe(code);
});
