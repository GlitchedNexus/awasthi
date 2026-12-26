import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { AvatarGroup } from "../../index";
test("overflow names remain available to assistive technology", () => {
  render(
    <AvatarGroup
      aria-label="Team"
      limit={1}
      members={[
        { id: "1", name: "Alex" },
        { id: "2", name: "Sam" },
        { id: "3", name: "Taylor" },
      ]}
    />,
  );
  expect(screen.getByRole("list", { name: "Team" })).toBeVisible();
  expect(screen.getByRole("img", { name: "Sam, Taylor" })).toHaveTextContent("+2");
});

test("changing the limit and membership updates the count and accessible names", () => {
  const members = [
    { id: "a", name: "Alex" },
    { id: "b", name: "Sam" },
  ];
  const { rerender } = render(<AvatarGroup members={members} limit={0} />);
  expect(screen.getByRole("img", { name: "Alex, Sam" })).toHaveTextContent("+2");
  rerender(<AvatarGroup members={members} limit={2} />);
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  expect(screen.getByRole("img", { name: "Sam" })).toHaveTextContent("S");
  rerender(<AvatarGroup members={[]} />);
  expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
});
