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
