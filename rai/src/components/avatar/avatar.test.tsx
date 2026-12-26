import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { Avatar } from "../../index";
test("the fallback uses first and last initials while preserving the accessible name", () => {
  render(<Avatar name="Alex Lee Morgan" />);
  expect(screen.getByRole("img", { name: "Alex Lee Morgan" })).toHaveTextContent("AM");
});

test("initials preserve combining marks and joined characters", () => {
  const name = "e\u0301va 👩‍💻";
  render(<Avatar name={name} />);
  expect(screen.getByRole("img", { name })).toHaveTextContent("E\u0301👩‍💻");
});

test("custom initials keep the original name and update when removed", () => {
  const { rerender } = render(<Avatar name="Design studio" initials="R" />);
  const avatar = screen.getByRole("img", { name: "Design studio" });
  expect(avatar).toHaveTextContent("R");
  rerender(<Avatar name="Kai" />);
  expect(avatar).toHaveAccessibleName("Kai");
  expect(avatar).toHaveTextContent("K");
});
