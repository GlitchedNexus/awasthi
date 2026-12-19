import { render, screen, within } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { DiffView } from "../../index";

test("each field reads its name, then the old and new values with their roles", () => {
  render(
    <DiffView
      changes={[
        { field: "criticality", label: "Criticality", before: "Medium", after: "High" },
        { field: "repository", label: "Repository", before: null, after: "github.com/acme/ledger" },
        { field: "description", before: "Payments ledger", after: "" },
      ]}
    />,
  );
  const terms = screen.getAllByRole("term");
  expect(terms.map((term) => term.textContent)).toEqual([
    "Criticality",
    "Repository",
    "description",
  ]);
  const values = screen.getAllByRole("definition").map((value) => value.textContent);
  expect(values).toEqual([
    "Before: Medium",
    "After: High",
    "Before: Not set",
    "After: github.com/acme/ledger",
    "Before: Payments ledger",
    "After: Not set",
  ]);
  const rows = terms.map((term) => term.parentElement);
  expect(rows.map((row) => row?.getAttribute("data-kind"))).toEqual([
    "changed",
    "added",
    "removed",
  ]);
  expect(within(rows[0]!).getByText("Medium").tagName).toBe("DEL");
  expect(within(rows[0]!).getByText("High").tagName).toBe("INS");
});

test("labels can be translated and an empty diff says so", () => {
  const { rerender } = render(
    <DiffView
      changes={[{ field: "owner", label: "Équipe", before: "Plateforme", after: "Paiements" }]}
      labels={{ before: "Avant", after: "Après", notSet: "Non défini" }}
    />,
  );
  expect(screen.getAllByRole("definition").map((value) => value.textContent)).toEqual([
    "Avant: Plateforme",
    "Après: Paiements",
  ]);
  rerender(<DiffView changes={[]} empty="Aucun changement" />);
  expect(screen.getByText("Aucun changement")).toBeVisible();
  expect(screen.queryByRole("term")).toBeNull();
});
