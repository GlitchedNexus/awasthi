# Templates

[Rai documentation](../README.md) · [Patterns](patterns.md)

Choose a template to see how several tasks share state across a screen or workflow. For a single task, start with [patterns](patterns.md).

| Template   | What to try                                                        | Resources                                                                                                                                                                          |
| ---------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Studio     | Set up a workspace, then create, filter and complete projects.     | [Guide](templates/studio.md) · [Storybook](https://glitchednexus.github.io/awasthi/rai/?path=/story/templates-studio--setup) · [Source](../../src/templates/studio/)               |
| Membership | Sign in with demo details, edit preferences and manage team roles. | [Guide](templates/membership.md) · [Storybook](https://glitchednexus.github.io/awasthi/rai/?path=/story/templates-membership--sign-in) · [Source](../../src/templates/membership/) |

When adapting a template, import components from `@glitchednexus/rai`. Both families use [shared template styles](../../src/templates/template.css) alongside [Rai’s package stylesheets](../styling/modular-css.md). The examples keep changes in memory until reload. Your app supplies routing and persistence.
