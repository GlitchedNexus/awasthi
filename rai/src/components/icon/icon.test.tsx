import { render, screen } from "@testing-library/react";
import { CircleAlertIcon, TrashIcon } from "lucide-react";
import { expect, test } from "vite-plus/test";
import { Button, Icon } from "../../index";

test("a decorative icon is hidden so the button keeps its text name", () => {
  const { container } = render(
    <Button>
      <Icon icon={TrashIcon} />
      Delete draft
    </Button>,
  );
  expect(screen.getByRole("button")).toHaveAccessibleName("Delete draft");
  const svg = container.querySelector("svg");
  expect(svg).toHaveAttribute("aria-hidden", "true");
  expect(svg).toHaveClass("rai-icon");
  expect(svg).not.toHaveAttribute("data-directional");
});

test("a labelled icon is exposed as an image with that name", () => {
  render(<Icon icon={CircleAlertIcon} label="Overdue" className="due" directional />);
  const image = screen.getByRole("img", { name: "Overdue" });
  expect(image).not.toHaveAttribute("aria-hidden");
  expect(image).toHaveClass("rai-icon", "due");
  expect(image).toHaveAttribute("data-directional", "true");
});
