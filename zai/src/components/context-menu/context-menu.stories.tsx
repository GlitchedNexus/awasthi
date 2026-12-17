import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  ContextMenuRoot,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  Card,
} from "../../index";
import { useState } from "react";
function Example({ disabled = false }: { disabled?: boolean }) {
  const [status, setStatus] = useState("Right-click or press Shift + F10");
  return (
    <ContextMenuRoot>
      <ContextMenuTrigger>
        <Card>Project brief — {status}</Card>
      </ContextMenuTrigger>
      <ContextMenuContent aria-label="File actions">
        <ContextMenuItem onClick={() => setStatus("Pinned")}>Pin</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem disabled={disabled} onClick={() => setStatus("Archived")}>
          Archive
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenuRoot>
  );
}
const meta = { component: Example } satisfies Meta<typeof Example>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const ReadOnlyArchive: StoryObj<typeof meta> = { args: { disabled: true } };
