# Density and spacing

[Rai documentation](../README.md)

Open **Patterns → Workspace → Library** in Storybook. Choose a guideline, toggle the preview or resize the divider. Use the Storybook density menu to preview a different scale. **Foundations → Density → Comparison** shows all three together.

Set `data-rai-density` on the document root for the whole app, including overlays rendered into the body. Set it on a subtree for a local override. At the default root font size, the scale is as follows.

| Density     | Minimum control height | Card padding |
| ----------- | ---------------------- | ------------ |
| compact     | 32px                   | 12px         |
| default     | 40px                   | 16px         |
| comfortable | 48px                   | 24px         |

Density adjusts default buttons, toolbar actions, inputs, select triggers, block skeletons and cards. Explicit small and large button sizes and the navigation header stay stable.

- Use `--rai-gutter` for responsive page margins and `--rai-panel-padding` inside panels.
- Use outlined or filled cards for ordinary groups. Use `variant="raised"` for a subtle shadow. Reserve `--rai-shadow-overlay` for overlays.
- Use `--rai-duration` for short feedback and `--rai-duration-panel` with `--rai-ease-out` for panel movement. Enable transitions inside `prefers-reduced-motion: no-preference`.
