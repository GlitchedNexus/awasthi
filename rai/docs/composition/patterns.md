# Patterns

[Rai documentation](../README.md) · [Templates](templates.md)

Choose a pattern for one task, even if it takes several steps. For a complete screen or a workflow that connects tasks, explore [templates](templates.md).

| Pattern              | What to try                                                                                              | Resources                                                                                                                                                                                                  |
| -------------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Channel setup        | Review publishing channels and go back without losing your selection.                                    | [Guide](patterns/channel-setup.md) · [Storybook](https://glitchednexus.github.io/awasthi/rai/?path=/story/patterns-channel-setup--overview) · [Source](../../src/patterns/channel-setup/channel-setup.tsx) |
| Search and filtering | Combine a title or ID search with file type filters.                                                     | [Storybook](https://glitchednexus.github.io/awasthi/rai/?path=/story/patterns-search-and-filtering--asset-library) · [Source](../../src/patterns/filtering/filtering.tsx)                                  |
| Settings             | Preview typeface, font size and line height changes, then reset them.                                    | [Storybook](https://glitchednexus.github.io/awasthi/rai/?path=/story/patterns-settings--typography) · [Source](../../src/patterns/settings/settings.tsx)                                                   |
| Workspace            | Select a guideline, resize the preview and reset its width.                                              | [Storybook](https://glitchednexus.github.io/awasthi/rai/?path=/story/patterns-workspace--library) · [Source](../../src/patterns/workspace/workspace.tsx)                                                   |
| Workspace details    | Dismiss a notice and expand configuration and shortcut sections.                                         | [Storybook](https://glitchednexus.github.io/awasthi/rai/?path=/story/patterns-workspace-details--overview) · [Source](../../src/patterns/workspace-details/workspace-details.tsx)                          |
| Analytics            | Compare build durations across two charts using the same [sample data](../../src/fixtures/analytics.ts). | [Storybook](https://glitchednexus.github.io/awasthi/rai/?path=/story/patterns-analytics--overview) · [Source](../../src/patterns/analytics/analytics.tsx)                                                  |

Open a story, select **Code** and choose **Copy**. Paste into `Example.tsx` in a React 19 app, install the packages listed at the top and render the default export. The copy includes sample data and Rai’s stylesheet import. Remove that import if your app already loads the required styles.

Your app owns routing, data fetching and saved preferences. In Next.js, use a [Client Component](../getting-started/nextjs.md) for interactive patterns.

For individual controls, see [workspace details](../components/workspace.md#workspace-details), [layout and split panes](../components/workspace.md#layout-and-split-panes) and [navigation](../components/workspace.md#navigation).
