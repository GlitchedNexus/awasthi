import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { expect, test, vi } from "vite-plus/test";
import { BreadcrumbItem, Breadcrumbs } from "../../index";

test("breadcrumbs list the trail in order and mark the current page without linking it", async () => {
  const user = userEvent.setup();
  render(
    <Breadcrumbs>
      <BreadcrumbItem href="/registry">Registry</BreadcrumbItem>
      <BreadcrumbItem href="/registry/payments">Payments</BreadcrumbItem>
      <BreadcrumbItem current>Settings</BreadcrumbItem>
    </Breadcrumbs>,
  );
  const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
  const items = within(nav).getAllByRole("listitem");
  expect(items.map((item) => item.textContent)).toEqual(["Registry", "Payments", "Settings"]);
  expect(
    within(nav)
      .getAllByRole("link")
      .map((link) => link.getAttribute("href")),
  ).toEqual(["/registry", "/registry/payments"]);
  expect(screen.getByText("Settings")).toHaveAttribute("aria-current", "page");
  await user.tab();
  expect(screen.getByRole("link", { name: "Registry" })).toHaveFocus();
  await user.tab();
  await user.tab();
  expect(document.body).toHaveFocus();
});

test("a router link renders through the render prop and receives the link styles", async () => {
  const user = userEvent.setup();
  const navigate = vi.fn();
  function RouterLink({ to, children, ...props }: ComponentProps<"a"> & { to: string }) {
    return (
      <a
        {...props}
        href={to}
        onClick={(event) => {
          event.preventDefault();
          navigate(to);
        }}
      >
        {children}
      </a>
    );
  }
  render(
    <Breadcrumbs aria-label="Location">
      <BreadcrumbItem render={<RouterLink to="/teams" />}>Teams</BreadcrumbItem>
      <BreadcrumbItem current>Platform</BreadcrumbItem>
    </Breadcrumbs>,
  );
  const link = within(screen.getByRole("navigation", { name: "Location" })).getByRole("link", {
    name: "Teams",
  });
  expect(link).toHaveClass("rai-breadcrumb-link");
  await user.click(link);
  expect(navigate).toHaveBeenCalledExactlyOnceWith("/teams");
});
