import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import userEvent from "@testing-library/user-event";
import { ToggleGroup, ToggleGroupItem } from "../../index";
test("arrow keys move focus and Space changes the selected view", async () => {
  const user = userEvent.setup();
  render(
    <ToggleGroup aria-label="View" defaultValue={["list"]}>
      <ToggleGroupItem value="list">List</ToggleGroupItem>
      <ToggleGroupItem value="grid">Grid</ToggleGroupItem>
    </ToggleGroup>,
  );
  await user.tab();
  await user.keyboard("{ArrowRight} ");
  expect(screen.getByRole("button", { name: "Grid", pressed: true })).toHaveFocus();
  expect(screen.getByRole("button", { name: "List", pressed: false })).toBeVisible();
});
test("multiple allows independent selections and ignores disabled items", async () => {
  const user = userEvent.setup();
  render(
    <ToggleGroup aria-label="Types" multiple defaultValue={["image"]}>
      <ToggleGroupItem value="image">Images</ToggleGroupItem>
      <ToggleGroupItem value="video">Videos</ToggleGroupItem>
      <ToggleGroupItem value="audio" disabled>
        Audio
      </ToggleGroupItem>
    </ToggleGroup>,
  );
  await user.click(screen.getByText("Videos"));
  await user.click(screen.getByText("Audio"));
  expect(screen.getAllByRole("button", { pressed: true })).toHaveLength(2);
  expect(screen.getByRole("button", { name: "Audio", pressed: false })).toBeVisible();
});
