import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { Text } from "../../index";

test("defaults to inline body copy", () => {
  render(<Text>Draft saved</Text>);
  const text = screen.getByText("Draft saved");
  expect(text.tagName).toBe("SPAN");
  expect(text).toHaveAttribute("data-variant", "body");
});
test("keeps heading semantics, native props and refs independent of presentation", () => {
  const ref = createRef<HTMLHeadingElement>();
  render(
    <Text as="h3" variant="caption" ref={ref} className="summary" id="status">
      Build status
    </Text>,
  );
  const heading = screen.getByRole("heading", { level: 3, name: "Build status" });
  expect(ref.current).toBe(heading);
  expect(heading).toHaveClass("rai-text", "summary");
  expect(heading).toHaveAttribute("id", "status");
  expect(heading).toHaveAttribute("data-variant", "caption");
});

test("a label styled as a caption still names its control", () => {
  render(
    <>
      <Text as="label" variant="caption" htmlFor="project">
        Project
      </Text>
      <input id="project" />
    </>,
  );
  expect(screen.getByRole("textbox", { name: "Project" })).toBeVisible();
});
