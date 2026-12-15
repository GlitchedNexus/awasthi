import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vite-plus/test";
import {
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxRoot,
  FieldLabel,
  FieldRoot,
} from "../../index";

type Team = { value: string; label: string };
const teams: Team[] = [
  { value: "platform", label: "Platform" },
  { value: "payments", label: "Payments" },
  { value: "identity", label: "Identity" },
];

function setup(props: { status?: string } = {}) {
  const user = userEvent.setup();
  const change = vi.fn();
  render(
    <FieldRoot>
      <FieldLabel>Owner team</FieldLabel>
      <ComboboxRoot items={teams} onValueChange={change}>
        <ComboboxInput placeholder="Search teams" />
        <ComboboxContent status={props.status} empty="No teams found">
          {(team: Team) => (
            <ComboboxItem key={team.value} value={team}>
              {team.label}
            </ComboboxItem>
          )}
        </ComboboxContent>
      </ComboboxRoot>
    </FieldRoot>,
  );
  return { user, change, input: screen.getByRole("combobox", { name: "Owner team" }) };
}

test("typing filters the options and Enter selects the highlighted team", async () => {
  const { user, change, input } = setup();
  await user.click(input);
  await user.keyboard("pay");
  const listbox = await screen.findByRole("listbox");
  expect(listbox).toBeVisible();
  expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual(["Payments"]);
  await user.keyboard("{ArrowDown}{Enter}");
  expect(change).toHaveBeenCalledWith(teams[1], expect.anything());
  expect(input).toHaveValue("Payments");
  await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  expect(input).toHaveFocus();
});

test("a search with no matches says so, and Escape closes the list", async () => {
  const { user, change, input } = setup();
  await user.click(input);
  await user.keyboard("billing");
  expect(await screen.findByText("No teams found")).toBeVisible();
  expect(screen.queryAllByRole("option")).toHaveLength(0);
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByText("No teams found")).toBeNull());
  expect(input).toHaveFocus();
  expect(change).not.toHaveBeenCalled();
});

test("the open and clear buttons have accessible names and clearing empties the field", async () => {
  const { user, change, input } = setup();
  // Inside a field, Base UI names the pointer-only open button after the field label.
  await user.click(screen.getByRole("button", { name: "Owner team" }));
  await user.click(await screen.findByRole("option", { name: "Identity" }));
  expect(input).toHaveValue("Identity");
  await user.click(screen.getByRole("button", { name: "Clear selection" }));
  expect(input).toHaveValue("");
  expect(change).toHaveBeenLastCalledWith(null, expect.anything());
});

test("a loading status replaces the empty message", async () => {
  const { user, input } = setup({ status: "Searching teams…" });
  await user.click(input);
  await user.keyboard("zzz");
  expect(await screen.findByText("Searching teams…")).toBeVisible();
  expect(screen.queryByText("No teams found")).toBeNull();
});
