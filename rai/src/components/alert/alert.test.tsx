import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vite-plus/test";
import { Alert, Button } from "../../index";

test("an alert shows its title, message, and action, and only danger interrupts", async () => {
  const user = userEvent.setup();
  const review = vi.fn();
  const { rerender } = render(
    <Alert
      tone="warning"
      title="Changes requested"
      action={<Button onClick={review}>Review feedback</Button>}
    >
      Update the data retention policy before resubmitting.
    </Alert>,
  );
  const status = screen.getByRole("status");
  expect(status).toHaveTextContent("Changes requested");
  expect(status).toHaveTextContent("Update the data retention policy before resubmitting.");
  expect(status).toHaveAttribute("data-tone", "warning");
  await user.click(screen.getByRole("button", { name: "Review feedback" }));
  expect(review).toHaveBeenCalledOnce();

  rerender(<Alert tone="danger" title="The application could not be submitted." />);
  expect(screen.queryByRole("status")).toBeNull();
  expect(screen.getByRole("alert")).toHaveTextContent("The application could not be submitted.");
});

test("an explicit role overrides the default", () => {
  render(
    <Alert role="note" tone="info">
      Approvals are recorded in the change history.
    </Alert>,
  );
  expect(screen.getByRole("note")).toHaveTextContent("Approvals are recorded");
});
