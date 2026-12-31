# Membership

[Rai documentation](../../README.md) · [Templates](../templates.md) · [React source](../../../src/templates/membership/membership.tsx)

Use Membership to explore how an account form and a team directory share a navigation shell. The demo runs in memory. Your application must authenticate users and enforce permissions on the server.

## Try the sign-in flow

Open [Sign In](https://glitchednexus.github.io/awasthi/rai/?path=/story/templates-membership--sign-in) and continue with the read-only sample details. Enter an incorrect code to see the field error. Edit the code to clear the error, then enter the displayed sample code and choose **Verify** to open the account screen.

`Authentication` clears the code and error when the step changes. The sample check runs in the browser and sends no credentials to a server.

## Compare saved settings with a draft

Open [Account Settings](https://glitchednexus.github.io/awasthi/rai/?path=/story/templates-membership--account-settings). Change the display name and choose **Discard** to restore the previous value. Edit it again and choose **Save changes**. Switch to Team and back using the [navigation shell](../../components/workspace.md#navigation). The saved name stays in place.

The account form owns its draft. The parent keeps the saved preferences and team members while you navigate. Reloading the page resets both.

## Manage team roles

Open [Team Management](https://glitchednexus.github.io/awasthi/rai/?path=/story/templates-membership--team-management) to start on the team screen. Add a member, change their role and remove them. New members start as viewers. Adding the same name with different capitalisation triggers a duplicate warning.

When adapting this workflow, use stable account IDs so people with the same name can belong to the same team. Decide how to handle unsaved edits during navigation and show a save confirmation only after your application accepts the change.
