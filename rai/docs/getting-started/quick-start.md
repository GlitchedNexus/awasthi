# Quick start

[Rai documentation](../README.md)

After [installing Rai](installation.md), create a profile form that updates a preview as you type.

```tsx
"use client";

import { useState } from "react";
import { FieldLabel, FieldRoot, Input, Stack, Text } from "@glitchednexus/rai";

export function ProfilePreview() {
  const [name, setName] = useState("");
  return (
    <Stack gap={3}>
      <FieldRoot>
        <FieldLabel>Display name</FieldLabel>
        <Input value={name} onChange={(event) => setName(event.currentTarget.value)} />
      </FieldRoot>
      <Text as="p" variant="caption">
        Public name: {name.trim() || "Anonymous"}
      </Text>
    </Stack>
  );
}
```

Render `<ProfilePreview />` in a page. Select the label to focus the input. Type a name, then clear the field to see the fallback. This example keeps the value in local React state.

See [forms and validation](../components/forms.md) for errors and submission.
