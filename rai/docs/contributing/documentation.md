# Documentation conventions

[Rai documentation](../README.md)

Start with the question a reader needs to answer. Search the [documentation index](../README.md) and [Storybook](https://glitchednexus.github.io/awasthi/rai/) for an existing answer before adding a page.

## Choose where to document a change

| Reader’s question                                        | Where to put the answer                                                               |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| What is Rai and how do I try it?                         | [Package README](../../README.md)                                                     |
| How do I accomplish a task or choose between approaches? | A guide in the appropriate folder below                                               |
| Which props and states can I try?                        | The component’s Storybook stories and generated API documentation                     |
| What changed in this version and how do I upgrade?       | [Changelog](../../CHANGELOG.md)                                                       |
| How do I start contributing?                             | [Contributor guide](../../CONTRIBUTING.md), with links to detailed maintenance guides |

### Choose a folder

| Folder             | Include                                                                                                                                                                              | Keep elsewhere                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `getting-started/` | Prerequisites, installation, a first working example and framework setup such as [Next.js](../getting-started/nextjs.md)                                                             | Detailed CSS choices belong in `styling/`. Building Rai from source belongs in `contributing/`.                                            |
| `foundations/`     | How and why to use shared design decisions such as colour, [typography](../foundations/typography.md), density, themes and tokens                                                    | Font loading belongs in `styling/`. Token generation belongs in `contributing/`.                                                           |
| `styling/`         | [Stylesheet groups](../styling/modular-css.md), import order, font loading and application CSS overrides                                                                             | Initial framework setup belongs in `getting-started/`. Explain the meaning of tokens in `foundations/`.                                    |
| `components/`      | Choosing and using controls, [accessibility](../components/accessibility.md), validation, interaction requirements and maturity                                                      | Keep exhaustive prop tables and interactive variants in Storybook. Put whole workflows in `composition/`.                                  |
| `composition/`     | How components share state, focus and responsibilities. Use [patterns](../composition/patterns.md) for a task and [templates](../composition/templates.md) for screens or workflows. | Link to individual control guidance in `components/`. Keep application-specific routing, data and business rules in the consuming project. |
| `contributing/`    | Developing Rai, [testing](testing.md), documentation rules, component promotion and [releases](releases.md)                                                                          | Installing the published package belongs in `getting-started/`. Version history belongs in the changelog.                                  |

### Handle overlapping topics

Give each explanation one home. Link directly to the relevant page or heading from related guides. Include enough context for readers to decide whether to follow the link.

For example, explain how to label a MultiSelect in [forms and validation](../components/forms.md). Show its disabled and selected states in Storybook. In a channel setup pattern, explain how the parent preserves selections when someone returns from the review step. Link to the form guide for labelling.

### Maintain the composition indexes

- Add one short row per task in [Patterns](../composition/patterns.md) or per family in [Templates](../composition/templates.md). Describe what to try and link to the live Storybook example and React source. For a family, choose the starting screen and link to the family folder.
- Add a guide only when the example needs explanation beyond the row, such as focus across steps, shared state or a decision the application must make. Keep simple examples in the index. Skip placeholder guides.
- Place the guide in `composition/patterns/<task>.md` or `composition/templates/<family>.md`. Link it from the row and link back to the category index. Keep the main documentation index focused on the two categories.
- Walk through the task, explain which component owns the state and describe what the app must supply. Link to individual component guides for API details. See [Channel setup](../composition/patterns/channel-setup.md) and [Studio](../composition/templates/studio.md).
- When an example changes or moves, update its row, guide and links together. When retiring it, remove the row, preserve useful guidance elsewhere and check incoming links.

## Documentation lifecycle

Every guide should serve a clear audience and answer a distinct question. Review its purpose as Rai changes.

### Creating and extending documentation

- **Extend a page** when the reader is already doing the same task. Add a new stylesheet dependency to the modular CSS table, for example.
- **Create a page** when a distinct task needs its own prerequisites, steps or examples and readers would look for it independently. A framework integration with its own setup is a good candidate.
- **Create a folder** when several related guides serve a distinct purpose that the existing categories cannot describe clearly. Explain the boundary in the PR, add it to the folder table and update the index. Skip empty folders and placeholder pages.
- **Skip a guide** for a private refactor, a one-off workaround or a proposal that has no usable implementation. Keep rationale in the PR or issue. Document shipped Preview features when useful and link to [component maturity](../components/maturity.md) so readers understand their stability.

### Reviewing and maintaining documentation

| When                             | What to review                                                                                                    |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| A PR changes public behaviour    | Update affected instructions, examples and Storybook stories in the same PR.                                      |
| A component moves to Established | Remove outdated Preview warnings and verify the documented API.                                                   |
| A minor release is prepared      | Check the affected guides for stale instructions, duplicate explanations and missing links from the index.        |
| A major release is prepared      | Review deprecated APIs, migration paths and whether the folder structure still matches the tasks readers perform. |

Keep guidance for supported features, including uncommon use cases and deprecated APIs that people still use. Mark deprecated APIs clearly, explain the replacement and use it in new examples. Preserve accessibility requirements and design rationale that still informs decisions.

Age, brevity or a missing incoming link alone does not justify deletion. If a useful page is hard to find, link it from the index and related guides. Automated checks can flag candidates, but a contributor should review each one.

### Consolidating and retiring documentation

- **Merge** pages that answer the same question. Keep the clearest explanation and move any unique examples into it. Fold a folder into another category if it no longer has a distinct purpose.
- **Move** application-specific instructions to the consuming project. When a guide repeats Storybook’s prop reference, keep the usage guidance and link to the interactive examples.
- **Retire** instructions for removed features and abandoned proposals. Keep version-specific migration steps in the [changelog](../../CHANGELOG.md) and proposal history in the original issue or PR. Use Git history and release tags for previous versions of guides. Avoid a separate archive directory.

Use this checklist before merging a documentation cleanup.

- [ ] Identify what is obsolete, duplicated or misplaced. Explain the decision and any replacement location in the PR.
- [ ] Preserve unique guidance, accessibility requirements and migration steps.
- [ ] Find references to the old filenames and heading anchors. Update the [index](../README.md), related guides, README, contributor instructions and Storybook links where applicable.
- [ ] Follow the updated links, preview the rendered Markdown, run changed examples and check formatting with `pnpm check` from `rai/`.

## Reviewing README changes

- Write for a developer installing from npm in an independent React project. Keep application-specific instructions in the consuming project.
- Use public package exports. Verify copyable examples with their imports and required CSS. Label excerpts that need application state or handlers.
- Keep the first example small. Link to detailed guides for additional configuration, tooling and release procedures.
- Use links that resolve on GitHub and npm. Give screenshots descriptive alternative text. Link to the catalog for changing counts and maturity information.

## Write and review a guide

1. Use a short, lowercase, hyphenated filename such as `quick-start.md`. Give the page one descriptive H1 and a link back to the [documentation index](../README.md). Use H2 headings for tasks and H3 headings for subsections.
2. Lead with the goal and prerequisites. For a walkthrough, show the steps in order and describe how to verify the result. Include relevant keyboard, focus and labelling behaviour.
3. Apply the same public import and example rules as the README to all application guides. Keep repository commands and directory conventions in contributor documentation. Composition guides may link to example source for inspection. Use public imports in application snippets.
4. Link each new page from its [composition index](#maintain-the-composition-indexes) or the main documentation index. When moving or renaming content, check links to both files and headings. Preview the rendered Markdown and run the examples you changed.
5. Update affected guides and stories alongside public behaviour changes. Record upgrade instructions under **Unreleased** in the changelog and follow the [PR checklist](../../CONTRIBUTING.md#before-opening-a-pull-request).
