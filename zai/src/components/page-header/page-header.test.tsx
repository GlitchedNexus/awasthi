import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vite-plus/test";
import { BreadcrumbItem, Breadcrumbs, Button, PageHeader } from "../../index";

test("breadcrumbs and page actions follow reading order around the page title", async () => {
  const user = userEvent.setup();
  const create = vi.fn();
  render(
    <PageHeader
      title="Projects"
      breadcrumbs={
        <Breadcrumbs>
          <BreadcrumbItem href="/workspace">Workspace</BreadcrumbItem>
          <BreadcrumbItem current>Projects</BreadcrumbItem>
        </Breadcrumbs>
      }
      description="All active projects"
      actions={<Button onClick={create}>New project</Button>}
    />,
  );
  expect(screen.getByRole("heading", { level: 1, name: "Projects" })).toBeVisible();
  expect(screen.getByText("All active projects")).toBeVisible();
  await user.tab();
  expect(
    within(screen.getByRole("navigation", { name: "Breadcrumb" })).getByRole("link", {
      name: "Workspace",
    }),
  ).toHaveFocus();
  await user.tab();
  await user.keyboard("{Enter}");
  expect(create).toHaveBeenCalledOnce();
});
