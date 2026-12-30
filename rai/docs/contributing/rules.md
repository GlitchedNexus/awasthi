# Rule registry

[Rai documentation](../README.md) · [Contributing](../../CONTRIBUTING.md)

Use the full rule ID in reviews, issues and automated diagnostics. Each prefix has one authoritative document. Edit the requirement there and link to it from other guides.

| Prefix | Scope                                                                                    | Authoritative document                                            |
| ------ | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `RAI`  | General contribution requirements, including accessibility, verification and attribution | [Rai contribution rules](../../AGENTS.md)                         |
| `ARC`  | Source ownership, import direction and public API boundaries                             | [Architecture rules](architecture.md#follow-dependency-direction) |

For example, cite [RAI-009](../../AGENTS.md#rai-009-commit-attribution) when reviewing a commit message. For a runtime dependency on sample data, cite [ARC-001](architecture.md#arc-001-production-code) and identify the import that needs to change.

## Maintain identifiers

- **Add** a rule for a requirement that contributors can verify. Keep recommendations and examples in ordinary prose. Choose the relevant prefix and append a hyphen and the next three-digit number, starting at `001`. Use the highest number ever assigned in that category plus one.
- **Amend** a rule in its authoritative document. Keep its ID when clarifying the same requirement or moving it within the document. Update affected links, diagnostics and tests. Never renumber rules to change their display order.
- **Retire** a rule by keeping its ID and marking it retired in the authoritative document. Give the reason and link to any replacement. Never reuse a retired ID. Assign a new ID when replacing a requirement with a different one.
- **Register a prefix** here only when a distinct group of requirements needs its own scope and authoritative document.

## Report violations

Include the ID, the affected code and a practical fix. For example, a review of a chart implementation might say:

> [ARC-001](architecture.md#arc-001-production-code) — BarChart imports sample data from `src/fixtures/charts.ts`. Pass the data from the story through the chart props.

Use the same ID in automated checks and review comments. A rule can require human review even when a tool checks part of it.
