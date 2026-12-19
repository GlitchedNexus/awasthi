import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vite-plus/test";
import {
  FieldLabel,
  FieldRoot,
  SelectContent,
  SelectItem,
  SelectRoot,
  SelectTrigger,
} from "../../index";

test("select allows keyboard selection and submits the selected value", async () => {
  const user = userEvent.setup();
  render(
    <form aria-label="Preferences">
      <FieldRoot>
        <FieldLabel>Frequency</FieldLabel>
        <SelectRoot
          name="frequency"
          defaultValue="weekly"
          items={{ daily: "Daily", weekly: "Weekly" }}
        >
          <SelectTrigger placeholder="Choose a frequency" />
          <SelectContent>
            <SelectItem value="daily">Daily</SelectItem>
            <SelectItem value="weekly">Weekly</SelectItem>
          </SelectContent>
        </SelectRoot>
      </FieldRoot>
    </form>,
  );

  const trigger = screen.getByRole("combobox", { name: /Frequency/ });
  await user.tab();
  expect(trigger).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(await screen.findByRole("listbox")).toBeVisible();
  await user.keyboard("{Home}{Enter}");

  expect(trigger).toHaveTextContent(/^Daily$/);
  expect(screen.getByRole("form", { name: "Preferences" })).toHaveFormValues({
    frequency: "daily",
  });
});

test("the selected option keeps the checkmark out of its label text", async () => {
  const user = userEvent.setup();
  render(
    <FieldRoot>
      <FieldLabel>Language</FieldLabel>
      <SelectRoot items={{ en: "English", fr: "French" }}>
        <SelectTrigger placeholder="Choose a language" />
        <SelectContent>
          <SelectItem value="en">English</SelectItem>
          <SelectItem value="fr">French</SelectItem>
        </SelectContent>
      </SelectRoot>
    </FieldRoot>,
  );

  const trigger = screen.getByRole("combobox", { name: /Language/ });
  await user.click(trigger);
  await user.click(await screen.findByRole("option", { name: "French" }));
  expect(trigger).toHaveTextContent(/^French$/);

  await user.click(trigger);
  const selected = await screen.findByRole("option", { name: "French", selected: true });
  expect(selected).toHaveTextContent(/^French$/);
});
