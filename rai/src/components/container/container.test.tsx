import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { Container } from "../../index";
test("switching to fluid width keeps the content mounted", () => {
  const { rerender } = render(
    <Container data-testid="content">
      <h1>Projects</h1>
    </Container>,
  );
  const heading = screen.getByRole("heading", { name: "Projects" });
  expect(screen.getByTestId("content")).not.toHaveAttribute("data-fluid");
  rerender(
    <Container fluid data-testid="content">
      <h1>Projects</h1>
    </Container>,
  );
  expect(screen.getByTestId("content")).toHaveAttribute("data-fluid", "true");
  expect(heading).toBeVisible();
});
