# Channel setup

[Rai documentation](../../README.md) · [Patterns](../patterns.md) · [Storybook](https://glitchednexus.github.io/awasthi/rai/?path=/story/patterns-channel-setup--overview) · [React source](../../../src/patterns/channel-setup/channel-setup.tsx)

Use this pattern when someone needs to review several choices before continuing. The selection and review steps share one list of channel IDs.

## Try the selection flow

1. Dismiss the notice. Focus moves to the **Publishing channels** selector.
2. Select **Web** or **Mobile**. **Print** is unavailable. **Review selection** becomes available once you select a channel.
3. Open the review step and check that focus moves to the **Review channels** heading.
4. Return to **Channels** using the stepper. The selector still shows your choices.

## Keep state and focus across steps

`ChannelSetup` owns the current step and selected IDs. The `MultiSelect` unmounts during review, so keeping the IDs in the parent lets it restore the selection through `value` when you return. The review step looks up labels from the same options. The banner’s **Select available channels** action skips disabled options.

The heading takes programmatic focus with `tabIndex={-1}`. The parent compares the previous and current step before moving focus, so the initial render leaves focus alone. Dismissing the banner uses a separate reference to focus the selector trigger.

## Adapt it to your app

Supply stable channel IDs and decide which options are available. The example ends at review. If you add a confirmation action, submit the selected IDs and keep them available for corrections if saving fails. See [forms and validation](../../components/forms.md) for field labelling and errors.
