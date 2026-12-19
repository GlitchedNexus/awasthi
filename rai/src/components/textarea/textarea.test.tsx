import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vite-plus/test";
import { FieldRoot, FieldLabel, FieldError, Textarea } from "../../index";

test("a labelled textarea preserves line breaks, its native ref and field state", async () => {
  const user = userEvent.setup();
  const ref = createRef<HTMLTextAreaElement>();
  render(
    <form aria-label="Project">
      <FieldRoot name="summary">
        <FieldLabel>Summary</FieldLabel>
        <Textarea ref={ref} rows={4} />
      </FieldRoot>
    </form>,
  );
  const summary = screen.getByRole("textbox", { name: "Summary" });
  expect(ref.current).toBe(summary);
  expect(ref.current?.rows).toBe(4);
  await user.tab();
  expect(summary).toHaveFocus();
  await user.keyboard("Design review{Enter}Friday");
  expect(summary).toHaveAttribute("data-filled");
  const form = screen.getByRole<HTMLFormElement>("form", { name: "Project" });
  expect(new FormData(form).get("summary")).toBe("Design review\nFriday");
});

test("textarea inherits validation, descriptions and disabled state from Field", () => {
  const { rerender } = render(
    <FieldRoot invalid>
      <FieldLabel>Summary</FieldLabel>
      <Textarea />
      <FieldError match>Enter a summary.</FieldError>
    </FieldRoot>,
  );
  const summary = screen.getByRole("textbox", { name: "Summary" });
  expect(summary).toBeInvalid();
  expect(summary).toHaveAccessibleDescription("Enter a summary.");
  rerender(
    <FieldRoot disabled>
      <FieldLabel>Summary</FieldLabel>
      <Textarea />
    </FieldRoot>,
  );
  expect(screen.getByRole("textbox", { name: "Summary" })).toBeDisabled();
});
