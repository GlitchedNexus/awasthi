import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { Logo, Loader } from "../../index";
test("only standalone marks announce a name", () => {
  render(
    <>
      <Logo label="Rai" size={48} />
      <Logo />
      <Loader variant="lattice" label="Loading projects" />
    </>,
  );
  expect(screen.getByRole("img", { name: "Rai" })).toHaveAttribute("width", "48");
  expect(screen.getAllByRole("img")).toHaveLength(1);
  expect(screen.getByRole("status", { name: "Loading projects" })).toBeVisible();
});
