import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { CommandMenu } from "./command-menu";

function WorkspaceCommands({ shortcut }: { shortcut?: boolean }) {
  const [view, setView] = useState("Projects");
  return (
    <div className="zai-story-preview">
      <CommandMenu
        shortcut={shortcut}
        commands={["Projects", "Members", "Settings"].map((name) => ({
          id: name,
          label: `Go to ${name}`,
          disabled: view === name,
          onSelect: () => setView(name),
        }))}
      />
      <output>Current view: {view}</output>
    </div>
  );
}

const meta = {
  component: WorkspaceCommands,
  parameters: { layout: "centered" },
  tags: ["!autodocs"],
} satisfies Meta<typeof WorkspaceCommands>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const WithoutShortcut: StoryObj<typeof meta> = { args: { shortcut: false } };
