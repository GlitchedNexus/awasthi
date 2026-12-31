# Studio

[Rai documentation](../../README.md) · [Templates](../templates.md) · [Studio source](../../../src/templates/studio/)

Use Studio when setup choices should carry into a working dashboard. Open [Setup](https://glitchednexus.github.io/awasthi/rai/?path=/story/templates-studio--setup) to try the full flow or [Dashboard](https://glitchednexus.github.io/awasthi/rai/?path=/story/templates-studio--dashboard) to start with sample projects.

## Carry setup choices into the dashboard

1. Enter a workspace name and choose a [density](../../foundations/density.md).
2. On the review step, use **Back** to change the density. Check that the name stays in place and focus follows the heading.
3. Choose **Open workspace**. The dashboard shows the trimmed name and uses the selected density.
4. Choose **Start over** to clear the name and restore the default density. The standalone dashboard omits this action.

[WorkspaceSetup](../../../src/templates/studio/workspace-setup.tsx) owns the name, density and current step. It applies `data-rai-density` to the wrapper around both screens and passes the name and restart action to the dashboard.

## Filter projects without changing totals

[ProjectDashboard](../../../src/templates/studio/project-dashboard.tsx) owns the full project list. Search by name or owner, filter by status and sort the table. The visible row count changes with the filters. The summary tiles count all projects.

Try marking a project as finished with **Active** selected. It leaves the filtered table and the completion count increases. Clear the filter to find it again and reopen it.

## Adapt it to your app

Decide which setup choices to persist and when to load projects. If you filter on the server, request totals for the whole workspace separately from the visible rows. The Code panel includes the [dashboard styles](../../../src/templates/studio/project-dashboard.css) alongside the [shared template styles](../../../src/templates/template.css) to keep owner names visible on narrow screens.
