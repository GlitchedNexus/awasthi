# Accessibility

[Rai documentation](../README.md)

## Give controls a name

Pair a `FieldLabel` and its control in a `FieldRoot`. Give icon-only buttons an accessible name that describes the action. Hide decorative icons when visible text already names the control. See [forms and validation](forms.md).

## Check keyboard behaviour

Use Tab and Shift+Tab to reach and leave controls. Check visible focus, activation with Enter or Space where supported, and Escape dismissal for overlays. Verify that closing a dialog returns focus to its trigger. If an action removes its own trigger, move focus to the next useful control.

## Review the rendered interface

Check light and dark themes, long labels and narrow layouts. Pair status colours with text. Verify announcements and reading order with a screen reader, especially after a step change or validation failure.
