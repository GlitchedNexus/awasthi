import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { Button } from "../button/button";
import { CopyButton } from "../copy-button/copy-button";
import { ToastProvider, useToastManager } from "../toast/toast";
import { Tooltip } from "../tooltip/tooltip";
import { PageHeader } from "../page-header/page-header";
import { Progress } from "./progress";

const meta = {
  component: Progress,
  args: { label: "Uploading assets", value: 65 },
  render: (args) => (
    <div className="rai-story-preview">
      <Progress {...args} />
    </div>
  ),
} satisfies Meta<typeof Progress>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Complete: Story = { args: { label: "Files uploaded", value: 100 } };
export const Indeterminate: Story = { args: { label: "Finding files", value: null } };

function ExportDemo() {
  const [value, setValue] = useState(0);
  const { add } = useToastManager();
  const running = value > 0 && value < 100;
  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => setValue((current) => Math.min(current + 5, 100)), 150);
    return () => clearInterval(interval);
  }, [running]);

  useEffect(() => {
    if (value === 100)
      add({
        id: "export",
        type: "success",
        title: "Export ready",
        description: "Copy the link to share the project report.",
      });
  }, [value, add]);

  return (
    <div className="rai-story-preview">
      <PageHeader title="Atlas" description="Project activity report" />
      <Progress label="Report export" value={value} />
      <Tooltip content="Prepare a shareable project report">
        <Button onClick={() => setValue(5)} focusableWhenDisabled disabled={running}>
          {running
            ? "Preparing report…"
            : value === 100
              ? "Create another report"
              : "Create report"}
        </Button>
      </Tooltip>
      {value === 100 && (
        <>
          <code className="rai-metadata">https://example.com/atlas/report</code>
          <Tooltip content="Copy the report URL to your clipboard">
            <CopyButton label="Copy link" text="https://example.com/atlas/report" />
          </Tooltip>
        </>
      )}
    </div>
  );
}

export const ReportExport: Story = {
  tags: ["!autodocs"],
  render: () => (
    <ToastProvider>
      <ExportDemo />
    </ToastProvider>
  ),
};
