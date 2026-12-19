import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { DescriptionList } from "../../index";
test("terms and rich descriptions retain their semantics", () => {
  render(<DescriptionList items={[{ term: "Owner", description: <strong>Alex</strong> }]} />);
  expect(screen.getByRole("term")).toHaveTextContent("Owner");
  expect(screen.getByRole("definition")).toHaveTextContent("Alex");
});
