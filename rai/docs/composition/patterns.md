# Patterns

[Rai documentation](../README.md) · [Templates](templates.md)

Choose a pattern for one task, even if it takes several steps. For a complete screen or a workflow that connects tasks, explore [templates](templates.md).

| Pattern              | What to try                                                                                           | Resources                                                                                                                                                                                                  |
| -------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Channel setup        | Review publishing channels and go back without losing your selection.                                 | [Guide](patterns/channel-setup.md) · [Storybook](https://glitchednexus.github.io/awasthi/rai/?path=/story/patterns-channel-setup--overview) · [Source](../../src/patterns/channel-setup/channel-setup.tsx) |
| Search and filtering | Combine a title or ID search with file type filters.                                                  | [Storybook](https://glitchednexus.github.io/awasthi/rai/?path=/story/patterns-search-and-filtering--asset-library) · [Source](../../src/patterns/filtering/filtering.tsx)                                  |
| Settings             | Preview typeface, font size and line height changes, then reset them.                                 | [Storybook](https://glitchednexus.github.io/awasthi/rai/?path=/story/patterns-settings--typography) · [Source](../../src/patterns/settings/settings.tsx)                                                   |
| Workspace            | Select a guideline, resize the preview and reset its width.                                           | [Storybook](https://glitchednexus.github.io/awasthi/rai/?path=/story/patterns-workspace--library) · [Source](../../src/patterns/workspace/workspace.tsx)                                                   |
| Workspace details    | Dismiss a notice and expand configuration and shortcut sections.                                      | [Storybook](https://glitchednexus.github.io/awasthi/rai/?path=/story/patterns-workspace-details--overview) · [Source](../../src/patterns/workspace-details/workspace-details.tsx)                          |
| Analytics            | Compare build durations across two charts using the same [sample data](../../src/fixtures/charts.ts). | [Storybook](https://glitchednexus.github.io/awasthi/rai/?path=/story/patterns-analytics--overview) · [Source](../../src/patterns/analytics/analytics.tsx)                                                  |

When adapting the source, import components from `@glitchednexus/rai`. Your app owns routing, data fetching and saved preferences. In Next.js, use a [Client Component](../getting-started/nextjs.md) for interactive patterns.

For individual controls, see [workspace details](../components/workspace.md#workspace-details), [layout and split panes](../components/workspace.md#layout-and-split-panes) and [navigation](../components/workspace.md#navigation).
