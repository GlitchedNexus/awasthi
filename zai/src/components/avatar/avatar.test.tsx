import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { Avatar } from "../../index";
test("the fallback uses first and last initials while preserving the accessible name", () => {
  render(<Avatar name="Alex Lee Morgan" />);
  expect(screen.getByRole("img", { name: "Alex Lee Morgan" })).toHaveTextContent("AM");
});
