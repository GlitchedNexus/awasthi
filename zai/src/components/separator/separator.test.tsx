import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { Separator } from "../../index";
test("the separator exposes its orientation", () => {
  render(<Separator orientation="vertical" />);
  expect(screen.getByRole("separator")).toHaveAttribute("aria-orientation", "vertical");
});
