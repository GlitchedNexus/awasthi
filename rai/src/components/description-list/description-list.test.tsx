import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { DescriptionList } from "../../index";
test("terms and rich descriptions retain their semantics", () => {
  render(<DescriptionList items={[{ term: "Owner", description: <strong>Alex</strong> }]} />);
  expect(screen.getByRole("term")).toHaveTextContent("Owner");
  expect(screen.getByRole("definition")).toHaveTextContent("Alex");
});

test("stacked descriptions retain order and interactive content", () => {
  render(
    <DescriptionList
      stacked
      items={[
        { term: "Project", description: <a href="/projects/atlas">Atlas</a> },
        { term: "Members", description: 0 },
      ]}
    />,
  );
  expect(screen.getAllByRole("term").map((term) => term.textContent)).toEqual([
    "Project",
    "Members",
  ]);
  expect(screen.getByRole("link", { name: "Atlas" })).toHaveAttribute("href", "/projects/atlas");
  expect(screen.getAllByRole("definition")[1]).toHaveTextContent("0");
});
