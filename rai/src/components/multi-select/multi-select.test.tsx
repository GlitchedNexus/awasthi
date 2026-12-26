import { render, screen, waitFor } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import userEvent from "@testing-library/user-event";
import { MultiSelect, FieldRoot, FieldLabel } from "../../index";
test("selects multiple options and restores focus on Escape", async () => {
  const user = userEvent.setup();
  render(
    <form aria-label="Publish">
      <FieldRoot>
        <FieldLabel>Channels</FieldLabel>
        <MultiSelect
          name="channels"
          options={[
            { value: "web", label: "Web" },
            { value: "mobile", label: "Mobile" },
          ]}
        />
      </FieldRoot>
    </form>,
  );
  const trigger = screen.getByRole("combobox", { name: "Channels" });
  await user.click(trigger);
  await user.click(await screen.findByRole("option", { name: "Web" }));
  await user.click(screen.getByRole("option", { name: "Mobile" }));
  await user.keyboard("{Escape}");
  await waitFor(() => expect(trigger).toHaveFocus());
  expect(new FormData(screen.getByRole<HTMLFormElement>("form")).getAll("channels")).toEqual([
    "web",
    "mobile",
  ]);
});
test("disabled options remain unavailable to keyboard users", async () => {
  const user = userEvent.setup();
  render(
    <FieldRoot>
      <FieldLabel>Channels</FieldLabel>
      <MultiSelect
        options={[
          { label: "Print", value: "print", disabled: true },
          { label: "Web", value: "web" },
        ]}
      />
    </FieldRoot>,
  );
  await user.tab();
  await user.keyboard("{Enter}");
  expect(await screen.findByRole("option", { name: "Print" })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  await user.keyboard("{Enter}");
  expect(screen.getByRole("option", { name: "Web", selected: true })).toBeVisible();
});

test("removing the last choice restores the placeholder and clears submitted values", async () => {
  const user = userEvent.setup();
  render(
    <form aria-label="Publish">
      <MultiSelect
        triggerProps={{ "aria-label": "Channels" }}
        name="channels"
        defaultValue={["web"]}
        placeholder="Choose channels"
        options={[{ value: "web", label: "Web" }]}
      />
    </form>,
  );
  const trigger = screen.getByRole("combobox", { name: "Channels" });
  await user.click(trigger);
  await user.click(await screen.findByRole("option", { name: "Web", selected: true }));
  await user.keyboard("{Escape}");
  expect(trigger).toHaveTextContent("Choose channels");
  expect(new FormData(screen.getByRole<HTMLFormElement>("form")).getAll("channels")).toEqual([]);
});
