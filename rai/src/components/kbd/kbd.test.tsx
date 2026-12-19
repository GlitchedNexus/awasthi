import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { Kbd } from "../../index";
test("keyboard instructions use native markup", () => {
  render(<Kbd>Escape</Kbd>);
  expect(screen.getByText("Escape").tagName).toBe("KBD");
});
