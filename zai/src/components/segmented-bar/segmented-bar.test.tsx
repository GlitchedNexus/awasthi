import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vite-plus/test";
import { SegmentedBar } from "../../index";

const parts = [
  { id: "images", label: "Images", value: 60 },
  { id: "video", label: "Video", value: 30 },
  { id: "empty", label: "Empty", value: 0 },
  { id: "other", label: "Other", value: 10, color: "other" as const },
];

test("the bar's description gives every part's amount and share", () => {
  render(<SegmentedBar label="Storage by file type" parts={parts} locale="en" />);
  expect(screen.getByRole("group", { name: "Storage by file type" })).toHaveAccessibleDescription(
    "Images 60 (60%), Video 30 (30%), Other 10 (10%) Use the arrow keys to read each value.",
  );
});

test("a thin bar prints its numbers in the legend and skips parts at zero", () => {
  render(<SegmentedBar label="Storage by file type" parts={parts} locale="en" />);
  const items = within(screen.getByRole("list")).getAllByRole("listitem");
  expect(items.map((item) => item.textContent)).toEqual([
    "Images60 · 60%",
    "Video30 · 30%",
    "Other10 · 10%",
  ]);
});

test("arrow keys read one part at a time", async () => {
  const user = userEvent.setup();
  render(<SegmentedBar label="Storage by file type" parts={parts} locale="en" />);
  await user.tab();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByText("Images 60 (60%)", { selector: "[aria-live]" })).toBeInTheDocument();
  await user.keyboard("{End}");
  expect(screen.getByText("Other 10 (10%)", { selector: "[aria-live]" })).toBeInTheDocument();
});
