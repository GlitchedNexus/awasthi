# Source layout and import boundaries

[Rai documentation](../README.md) · [Contributing](../../CONTRIBUTING.md) · [Rule registry](rules.md)

Start in the component family that owns the behaviour. When another family needs the same code, decide whether the original family still owns it or the two families share a responsibility.

## Choose a home

| Location                            | Responsibility                                                                      | Example                                                                                                          |
| ----------------------------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `src/components/<family>/`          | A public component or compound family, its local helpers, styles, tests and stories | GanttChart keeps its sample plan in `gantt-chart/story-data.ts` because only its own story and test use it.      |
| `src/internal/<area>/`              | Private implementation shared across families                                       | TreeList and TreeTable share tree traversal and rendering in `internal/tree/`.                                   |
| `src/internal/utils/`               | Small helpers with no specific component owner                                      | `withClassName` combines Rai classes with consumer classes and state callbacks.                                  |
| `src/fixtures/`                     | Sample data and helpers shared by tests and stories across families                 | Chart stories and the analytics pattern use `fixtures/charts.ts`. Tree stories and tests use `fixtures/tree.ts`. |
| `src/stories/` and `src/templates/` | Standalone guides, patterns and example screens                                     | A channel setup pattern demonstrates a workflow with several components.                                         |
| `src/styles/` and `src/brand/`      | Shared tokens, stylesheet entry points and brand assets                             | `styles/advanced.css` includes the shared tree styles and the individual tree component styles.                  |
| `src/index.ts`                      | Supported component and type exports                                                | Consumers import `TreeList` and `TreeOptions` from `@glitchednexus/rai`.                                         |

A second consumer is a reason to review ownership. For example, Avatar still owns the initials fallback used by UserMenu. Extract a helper when shared behaviour needs to evolve consistently across families. Create a new internal directory only when it has a concrete responsibility.

## Follow dependency direction

### ARC-001 Production code

Keep fixtures, family-local sample data, tests, stories and templates out of the dependency graph rooted at `src/index.ts`.

### ARC-002 Components

Import implementations directly. Importing the public entry point inside a component can introduce a cycle through its own re-export.

### ARC-003 Internals

Use direct imports for shared helpers. An internal renderer can depend on a specific primitive such as Icon. Keep the public entry point out of internal modules.

### ARC-004 Component composition

Reuse existing components through their defining modules. For example, a component can import `Button` from `../button/button`.

### ARC-005 Fixtures

Share data and pure helpers without importing stories, tests or runtime components. Use type-only imports for public contracts, as in [the tree fixture](../../src/fixtures/tree.ts).

### ARC-006 Templates

Compose the public API through `../index` in repository templates. Show `@glitchednexus/rai` in examples intended for copying into an application.

### ARC-007 Cycles

Keep runtime imports acyclic. If two families need each other, review ownership and extract their common dependency where appropriate.

### ARC-008 Public API

Keep internal paths out of the `exports` map in [package.json](../../package.json). Types deliberately re-exported by [the public entry point](../../src/index.ts) remain supported even when their definitions live in `internal/`.

### ARC-009 Package independence

Keep sibling application imports, routing, data fetching and application-specific business logic outside Rai.

### ARC-010 Shared implementation

Place extracted production helpers in the narrowest suitable internal area. Keep shared example data in fixtures and family-specific helpers with their owner.

## Check boundaries

Run `pnpm check` from `rai/`. Oxlint reports runtime cycles and self-imports under ARC-007. Run `pnpm check:boundaries` on its own to trace a folder violation to the importing file, line and rule. The [boundary tests](../../test/boundaries.test.mjs) resolve literal TypeScript imports and re-exports, including directory imports and dynamic imports with a literal path.

For ARC-005, use `import type { TreeMove } from "../index"`. With Rai’s TypeScript settings, `import { type TreeMove }` can leave an empty runtime import.

For ARC-008, run `pnpm build && pnpm test:package`. The [public API baseline](../../test/public-api.json) records package paths, their targets, runtime names and type-only names. For an intentional API change, review the diff and edit the affected entries by hand. Add a [consumer example](../../test/consumer/contracts.ts) for changed type contracts. The name check alone cannot detect signature changes.

Review computed paths, CSS dependencies, application-specific logic and ownership decisions manually.

## Review an internal move

1. Check every importer, including tests, stories and stylesheet entry points. Preserve the public names, types and package paths.
2. Run `pnpm verify` from `rai/`. Compare the built exports, declarations and bundle sizes with the base branch. Investigate unexpected differences.
3. Follow the [browser and package checks](testing.md) for affected examples and consumers. A file move alone should leave existing visual snapshots unchanged.
