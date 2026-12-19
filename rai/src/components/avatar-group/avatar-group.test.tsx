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
