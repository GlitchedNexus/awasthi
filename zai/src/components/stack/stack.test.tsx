import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import userEvent from "@testing-library/user-event";
import { Stack, Button } from "../../index";
test("a wrapping row keeps actions in keyboard order", async () => {
  const user = userEvent.setup();
  render(
    <Stack role="toolbar" aria-label="Actions" direction="row" wrap>
      <Button>Publish</Button>
      <Button>Save</Button>
    </Stack>,
  );
  expect(screen.getByRole("toolbar", { name: "Actions" })).toHaveStyle({
    flexDirection: "row",
    flexWrap: "wrap",
  });
  await user.tab();
  expect(screen.getByRole("button", { name: "Publish" })).toHaveFocus();
  await user.tab();
  expect(screen.getByRole("button", { name: "Save" })).toHaveFocus();
});
