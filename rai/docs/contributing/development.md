# Development

[Rai documentation](../README.md)

Start with [local setup](../../CONTRIBUTING.md#local-setup).

Storybook runs on port 6006. Use the theme toolbar to preview light, dark, and system modes. Open **Layout → Navigation Shell → Expanded** for a workspace with a sortable table, row selection, and searchable commands.

The catalog groups stories under **Brand**, **Foundations**, **Layout**, **Components**, **Data Visualization**, **Patterns** and **Templates**. When moving an existing story, keep its original metadata `id` so bookmarked stories and docs keep working.

Keep Brand and Foundations guides in `src/stories/`. Colocate each pattern or template with its story under `src/patterns/<task>/` or `src/templates/<family>/`. Follow the [template](architecture.md#arc-006-templates) and [pattern](architecture.md#arc-011-patterns) rules when choosing a home.

Storybook disables autodocs for guides, patterns and templates. Patterns and Templates show live examples only. Component stories in `src/components/` retain autodocs by default, regardless of their sidebar section. The Storybook build checks the generated catalog.

Each component has a folder under `src/components/` for its implementation, styles, and any tests or stories that cover it. The Field examples and tests also cover Input.

| Command                    | Checks or output                                                       |
| -------------------------- | ---------------------------------------------------------------------- |
| `pnpm check`               | Formatting, lint, types and import boundaries                          |
| `pnpm check:scripts`       | Type-check the tooling scripts and boundary tests                      |
| `pnpm check:boundaries`    | [Source import rules](architecture.md#check-boundaries)                |
| `pnpm exec vp check --fix` | Formatting and lint fixes                                              |
| `pnpm test`                | Component behavior and accessible semantics                            |
| `pnpm build`               | JavaScript, declarations, and CSS in `dist/`                           |
| `pnpm setup:next`          | [Local Next.js consumer](testing.md#local-nextjs-consumer)             |
| `pnpm test:package`        | Built-package exports, server rendering, and a Vite consumer build     |
| `pnpm build:css`           | Build the full and modular CSS for browser tests                       |
| `pnpm report:css`          | Rebuild CSS and report raw, gzip and Brotli sizes by bundle and source |
| `pnpm build:storybook`     | Static component catalog in `storybook-static/`                        |

`pnpm verify` runs the same checks as the **Verify Rai** CI job. See [RAI-007](../../AGENTS.md#rai-007-verification) for verification requirements.

See [testing](testing.md) for package and browser checks.

## Code comments

- Start each tooling script and [shared fixture](architecture.md#arc-005-fixtures) with a short JSDoc `@file` summary. In other files, add one when the module’s purpose needs context.
- Use JSDoc (`/** … */`) for named functions, arrow helpers, types and datasets so editors can show their purpose on hover. Explain what callers need to know, such as units, ordering, missing values, side effects or failure cases. Let TypeScript describe the types.
- Use `//` near the relevant code to explain a local decision or constraint. Skip comments that repeat the code.

See [color conversions](../../scripts/color-math.ts), [chart data](../../src/fixtures/charts.ts) and [tree updates](../../src/fixtures/tree.ts) for examples.

## Tooling scripts

Use the Node version in [`.node-version`](../../.node-version) to run `scripts/*.ts` directly. Use explicit `.ts` extensions for local imports and `import type` for types. Node strips types without checking them, so `pnpm check` also runs `pnpm check:scripts` with the [scripts configuration](../../scripts/tsconfig.json).

The [boundary suite](../../test/boundaries.test.ts) reads source files and runs before the first build. Run `pnpm build && pnpm test:package` for the [package suite](../../test/package.test.ts). Its [TypeScript check](../../test/tsconfig.json) uses the generated declarations and token JSON so it needs a fresh build.

After changing a script, run the corresponding pnpm command and check its generated files. For a release preview, omit `--write`.

## Tokens and brand assets

[`src/styles/tokens.css`](../../src/styles/tokens.css) holds the shared identity. Each color token picks a step of the color scales for light mode first and dark mode second. Edit values here to update every app. The same file holds the chart colors, typography, spacing, corner radii, elevation, and overlay levels. [`src/styles/tailwind.css`](../../src/styles/tailwind.css) maps these tokens to Tailwind utility names.

The color scales live in [`scripts/palette.ts`](../../scripts/palette.ts), and `pnpm palette` writes them to `src/styles/palette.css`. Use a token in components, and a scale step only when no token fits. `pnpm check:colors`, part of `pnpm verify`, checks text and graphic contrast in both modes and the chart series order for color-blind readers. It fails the build on any problem. The **Foundations / Color** story shows every scale and token.

Edit `src/brand/lattice.json` and run `pnpm brand` to regenerate the four brand assets. Verification checks that they stay in sync.

## Copyable examples

For each pattern or template story, pass the implementation to [exampleSource](../../src/stories/example-source.ts) with a Vite `?raw` import. Match `render` to the live starting screen. Use named imports in the implementation so the helper can merge them and replace `../../index` with the public package. Supply local modules in `dependencies` keyed by their exact import paths, and include template CSS in `styles` in cascade order. See [Studio setup](../../src/templates/studio/studio.stories.tsx) and run the [browser checks](testing.md#browser-checks).

## Public Storybook

[Open Rai Storybook](https://glitchednexus.github.io/awasthi/rai/). The **Project documentation** workflow publishes the verified static build under `/rai/` on the repository Pages site after all three checks pass on `main`. To redeploy, run **Project documentation** from the Actions tab on `main`. Pull requests produce a downloadable preview artifact.

Pages replaces the entire site on each deployment. If another project needs Pages, assemble both directories in the same artifact.
