import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Button } from "../button/button";
import { ToastProvider, useToastManager } from "./toast";

function SaveProject({ error = false }: { error?: boolean }) {
  const { add } = useToastManager();
  return (
    <Button
      onClick={() =>
        add(
          error
            ? {
                type: "error",
                title: "Could not save",
                description: "Check your connection and try again.",
                timeout: 0,
              }
            : {
                type: "success",
                title: "Changes saved",
                description: "Your team can see the latest version.",
              },
        )
      }
    >
      Save changes
    </Button>
  );
}

function ArchiveProject() {
  const [archived, setArchived] = useState(false);
  const { add } = useToastManager();
  return (
    <Button
      disabled={archived}
      onClick={() => {
        setArchived(true);
        add({
          title: "Atlas archived",
          timeout: 0,
          actionProps: { children: "Undo", onClick: () => setArchived(false) },
        });
      }}
    >
      {archived ? "Archived" : "Archive project"}
    </Button>
  );
}

const meta = {
  component: ToastProvider,
  parameters: { layout: "centered" },
  tags: ["!autodocs"],
} satisfies Meta<typeof ToastProvider>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { args: { children: <SaveProject /> } };
export const WithAction: Story = { args: { children: <ArchiveProject /> } };
export const PersistentError: Story = { args: { children: <SaveProject error /> } };
