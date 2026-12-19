import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { DatePicker, FieldRoot, FieldLabel } from "../../index";
import { fireEvent } from "@testing-library/react";
test("date values respect native constraints and submit as calendar dates", () => {
  render(
    <form aria-label="Release">
      <FieldRoot>
        <FieldLabel>Publish date</FieldLabel>
        <DatePicker name="date" min="2026-01-01" required />
      </FieldRoot>
    </form>,
  );
  const date = screen.getByLabelText("Publish date");
  fireEvent.change(date, { target: { value: "2025-12-31" } });
  expect(date).toBeInvalid();
  fireEvent.change(date, { target: { value: "2026-01-01" } });
  expect(date).toBeValid();
  expect(new FormData(screen.getByRole<HTMLFormElement>("form")).get("date")).toBe("2026-01-01");
});
