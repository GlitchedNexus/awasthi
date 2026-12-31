# Templates

[Rai documentation](../README.md) · [Patterns](patterns.md)

Choose a template to see how several tasks share state across a screen or workflow. For a single task, start with [patterns](patterns.md).

| Template   | What to try                                                        | Resources                                                                                                                                                                          |
| ---------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Studio     | Set up a workspace, then create, filter and complete projects.     | [Guide](templates/studio.md) · [Storybook](https://glitchednexus.github.io/awasthi/rai/?path=/story/templates-studio--setup) · [Source](../../src/templates/studio/)               |
| Membership | Sign in with demo details, edit preferences and manage team roles. | [Guide](templates/membership.md) · [Storybook](https://glitchednexus.github.io/awasthi/rai/?path=/story/templates-membership--sign-in) · [Source](../../src/templates/membership/) |

Choose a starting screen in Storybook, select **Code** and choose **Copy**. Paste into `Example.tsx` in a React 19 app, install the packages listed at the top and render the default export.

If your app already loads [Rai’s styles](../styling/modular-css.md), remove the stylesheet import. Keep the `<style>` element for template-specific CSS.

The examples keep changes in memory until reload. Your app supplies routing and persistence.
