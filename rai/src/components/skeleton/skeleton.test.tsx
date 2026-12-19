import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { Skeleton } from "../../index";

test("skeletons stay out of the accessibility tree while the region reports that it is busy", () => {
  render(
    <section aria-busy="true" aria-label="Applications">
      <Skeleton variant="circle" />
      <Skeleton lines={3} width="20rem" />
      <Skeleton variant="block" height={120} />
    </section>,
  );
  const region = screen.getByRole("region", { name: "Applications" });
  expect(region).toHaveAttribute("aria-busy", "true");
  expect(region).toHaveTextContent("");
  for (const child of region.children) expect(child).toHaveAttribute("aria-hidden", "true");
  expect(region.children[1]?.children).toHaveLength(3);
  expect(region.children[1]).toHaveStyle({ inlineSize: "20rem" });
  expect(region.children[2]).toHaveStyle({ blockSize: "120px" });
});
