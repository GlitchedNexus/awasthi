import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import userEvent from "@testing-library/user-event";
import { SearchInput, FieldRoot, FieldLabel } from "../../index";
test("a labelled search control submits and clears a native search term", async () => {
  const user = userEvent.setup();
  render(
    <form aria-label="Library">
      <FieldRoot>
        <FieldLabel>Find assets</FieldLabel>
        <SearchInput name="q" />
      </FieldRoot>
    </form>,
  );
  const input = screen.getByRole("searchbox", { name: "Find assets" });
  await user.type(input, "Zai");
  expect(new FormData(screen.getByRole<HTMLFormElement>("form")).get("q")).toBe("Zai");
  await user.clear(input);
  expect(input).toHaveValue("");
});
test("a disabled search cannot be edited", async () => {
  render(<SearchInput aria-label="Files" disabled />);
  const input = screen.getByRole("searchbox", { name: "Files" });
  await userEvent.setup().type(input, "abc");
  expect(input).toHaveValue("");
});
