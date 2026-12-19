import { render, screen, within } from "@testing-library/react";
import { CheckIcon, PauseIcon } from "lucide-react";
import { expect, test } from "vite-plus/test";
import { Timeline, TimelineItem } from "../../index";

test("events are an ordered list that reads title, actor, and time in order", () => {
  render(
    <Timeline aria-label="Review history" locale="en-GB" timeZone="UTC">
      <TimelineItem title="Submitted" actor="Sam Ortiz" time="2026-12-01T09:30:00Z" />
      <TimelineItem
        title="Approved"
        actor="Priya Raman"
        time={new Date("2026-12-03T14:05:00Z")}
        icon={CheckIcon}
        tone="success"
      >
        <p>Retention policy looks good.</p>
      </TimelineItem>
    </Timeline>,
  );
  const list = screen.getByRole("list", { name: "Review history" });
  const items = within(list).getAllByRole("listitem");
  expect(items).toHaveLength(2);
  expect(items[1]).toHaveTextContent(
    /^Approved\s*Priya Raman\s*3 Dec 2026, 14:05\s*Retention policy looks good\.$/,
  );
  expect(items[1]).toHaveAttribute("data-tone", "success");
  expect(items[1]?.querySelector("svg")).toHaveAttribute("aria-hidden", "true");

  const time = within(items[0]!).getByText("1 Dec 2026, 09:30");
  expect(time.tagName).toBe("TIME");
  expect(time).toHaveAttribute("dateTime", "2026-12-01T09:30:00.000Z");
});

test("a custom formatter changes the visible time and keeps the full date as a tooltip", () => {
  render(
    <Timeline aria-label="Lifecycle" locale="en-GB" timeZone="UTC" formatTime={() => "2 days ago"}>
      <TimelineItem title="Suspended" icon={PauseIcon} tone="warning" time="2026-12-10T08:00:00Z" />
      <TimelineItem title="Imported from the previous registry" time="not a date" />
    </Timeline>,
  );
  const time = screen.getByText("2 days ago");
  expect(time).toHaveAttribute("title", "10 Dec 2026, 08:00");
  const [, imported] = screen.getAllByRole("listitem");
  expect(imported?.querySelector("time")).toBeNull();
});
