import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { Grid, Card } from "../../index";
test("responsive tracks use the requested minimum and preserve list order", () => {
  render(
    <Grid data-testid="projects" minWidth="12rem">
      <Card>
        <h2>One</h2>
      </Card>
      <Card>
        <h2>Two</h2>
      </Card>
    </Grid>,
  );
  expect(screen.getByTestId("projects").style.gridTemplateColumns).toContain("min(100%, 12rem)");
  expect(screen.getAllByRole("heading").map((e) => e.textContent)).toEqual(["One", "Two"]);
});
