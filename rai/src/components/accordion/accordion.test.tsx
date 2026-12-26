import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import userEvent from "@testing-library/user-event";
import { AccordionRoot, AccordionItem, AccordionTrigger, AccordionPanel } from "../../index";
test("headings toggle by keyboard and only one opens by default", async () => {
  const user = userEvent.setup();
  render(
    <AccordionRoot>
      <AccordionItem value="a">
        <AccordionTrigger headingLevel={2}>Profile</AccordionTrigger>
        <AccordionPanel>Profile details</AccordionPanel>
      </AccordionItem>
      <AccordionItem value="b">
        <AccordionTrigger>Access</AccordionTrigger>
        <AccordionPanel>Access details</AccordionPanel>
      </AccordionItem>
    </AccordionRoot>,
  );
  expect(screen.getByRole("heading", { level: 2, name: "Profile" })).toBeVisible();
  await user.tab();
  await user.keyboard("{Enter}");
  expect(screen.getByText("Profile details")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Access" }));
  expect(screen.getByRole("button", { name: "Profile", expanded: false })).toBeVisible();
  expect(screen.getByText("Access details")).toBeVisible();
});

test("multiple panels stay open independently and disabled items cannot expand", async () => {
  const user = userEvent.setup();
  render(
    <AccordionRoot multiple defaultValue={["Team"]}>
      {["Team", "Roles", "Billing"].map((section) => (
        <AccordionItem key={section} value={section} disabled={section === "Billing"}>
          <AccordionTrigger>{section}</AccordionTrigger>
          <AccordionPanel>{section} settings</AccordionPanel>
        </AccordionItem>
      ))}
    </AccordionRoot>,
  );
  await user.click(screen.getByRole("button", { name: "Roles" }));
  expect(screen.getByText("Team settings")).toBeVisible();
  expect(screen.getByText("Roles settings")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Billing" }));
  expect(screen.getByRole("button", { name: "Billing", expanded: false })).toBeVisible();
});
