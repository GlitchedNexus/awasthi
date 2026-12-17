import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { Card } from "../../index";

test("a filled card preserves its heading and custom classes", () => {
  render(
    <Card className="project" variant="filled">
      <h2>Atlas</h2>
    </Card>,
  );
  const card = screen.getByRole("heading", { name: "Atlas" }).parentElement;
  expect(card).toHaveClass("zai-card", "project");
  expect(card).toHaveAttribute("data-variant", "filled");
});
